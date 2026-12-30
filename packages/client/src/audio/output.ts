import { FishAgentError } from "../errors.js";

/** Throws `device_change_failed` where the browser cannot route audio output (`setSinkId`). */
export function assertOutputSelectionSupported(): void {
  if (typeof HTMLMediaElement === "undefined" || !("setSinkId" in HTMLMediaElement.prototype)) {
    throw new FishAgentError(
      "device_change_failed",
      "This browser does not support selecting an audio output device",
    );
  }
}

export interface AudioOutputOptions {
  /**
   * Fires each time a `play()` on the agent's speech stream resolves, which is
   * the one reliable "the browser allows playback" signal under autoplay
   * policies. Other tracks (background ambience) do not report, and neither
   * does a `play()` that resolves after the track went away.
   */
  onPlaybackStarted?: () => void;
}

/**
 * Agent audio playback, one detached <audio> element per remote track (browser
 * only; inert elsewhere). The agent may publish speech and background ambience
 * as separate tracks, so a later track must never replace an earlier one.
 */
export class AudioOutput {
  private readonly elements = new Map<string, HTMLAudioElement>();
  /** Created by setSinkId() before any audio arrives; the first track adopts it. */
  private spare?: HTMLAudioElement;
  /** The agent's speech track, the one whose playback the runtime waits for. */
  private voiceId?: string;
  private volume = 1;
  private sinkId?: string;
  private pendingSwitch?: Promise<void>;
  private readonly initialRoutes = new WeakMap<HTMLAudioElement, Promise<void>>();

  constructor(private readonly options: AudioOutputOptions = {}) {}

  private createElement(): HTMLAudioElement | undefined {
    if (typeof document === "undefined") {
      return undefined;
    }
    const element = document.createElement("audio");
    element.autoplay = true;
    // Same-effect attribute as playsInline for iOS Safari without DOM typings noise.
    element.setAttribute("playsinline", "");
    element.volume = this.volume;
    if (this.sinkId !== undefined) {
      // Validated when it was chosen; a device lost since then keeps the default route.
      this.initialRoutes.set(element, element.setSinkId(this.sinkId).catch(() => {}));
    }
    return element;
  }

  private allElements(): HTMLAudioElement[] {
    const all = [...this.elements.values()];
    if (this.spare) {
      all.push(this.spare);
    }
    return all;
  }

  /** `voice` marks the agent's speech track, whose playback is reported. */
  setStream(id: string, stream: MediaStream, voice = false): void {
    let element = this.elements.get(id);
    if (!element) {
      element = this.spare ?? this.createElement();
      this.spare = undefined;
      if (!element) {
        // No DOM (React Native): native WebRTC plays a subscribed track on its
        // own, with no autoplay gate, so the speech track arriving is playback.
        if (voice) {
          this.options.onPlaybackStarted?.();
        }
        return;
      }
      this.elements.set(id, element);
    }
    if (voice) {
      this.voiceId = id;
    }
    element.srcObject = stream;
    void this.play(id, element).catch(() => {
      // Autoplay policy: playback stays pending until startAudio() runs in a user gesture.
    });
  }

  removeStream(id: string): void {
    const element = this.elements.get(id);
    if (element) {
      element.srcObject = null;
      element.remove();
      this.elements.delete(id);
    }
    if (this.voiceId === id) {
      this.voiceId = undefined;
    }
  }

  /** Call from a user gesture to satisfy browser autoplay policies. */
  async startAudio(): Promise<void> {
    await Promise.all([...this.elements].map(([id, element]) => this.play(id, element)));
  }

  private async play(id: string, element: HTMLAudioElement): Promise<void> {
    const stream = element.srcObject;
    await element.play();
    // A late resolution for a removed track or a replaced stream says nothing
    // about the stream playing now.
    if (
      id === this.voiceId &&
      this.elements.get(id) === element &&
      stream !== null &&
      element.srcObject === stream
    ) {
      this.options.onPlaybackStarted?.();
    }
  }

  /**
   * Route playback to an output device. An element is created on demand so
   * the browser validates the device id right here, even before the agent's
   * audio arrives. Rejects with `device_change_failed` where output selection
   * is unsupported or the device cannot be used.
   */
  setSinkId(sinkId: string): Promise<void> {
    // Finish switching or rolling back all tracks before applying the next choice.
    const run = () => this.switchDevice(sinkId);
    const next = this.pendingSwitch ? this.pendingSwitch.then(run, run) : run();
    this.pendingSwitch = next;
    return next.finally(() => {
      if (this.pendingSwitch === next) {
        this.pendingSwitch = undefined;
      }
    });
  }

  private async switchDevice(sinkId: string): Promise<void> {
    assertOutputSelectionSupported();
    if (this.elements.size === 0) {
      this.spare ??= this.createElement();
    }
    const switched = new Set<HTMLAudioElement>();
    let pending = this.allElements();
    while (pending.length) {
      const results = await Promise.allSettled(
        pending.map(async (element) => {
          // A new track may still be applying the previous device.
          const initial = this.initialRoutes.get(element);
          if (initial) {
            await initial;
          }
          await element.setSinkId(sinkId);
          switched.add(element);
        }),
      );
      const failure = results.find((result) => result.status === "rejected");
      if (failure) {
        // Wait for every switch before rolling back. The old device may be gone too.
        await Promise.allSettled(
          [...switched].map(async (element) => element.setSinkId(this.sinkId ?? "")),
        );
        throw new FishAgentError(
          "device_change_failed",
          "Could not switch to the requested audio output device",
          { cause: failure.reason },
        );
      }
      // A track can arrive while the browser is switching the others.
      pending = this.allElements().filter((element) => !switched.has(element));
    }
    this.sinkId = sinkId;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    for (const element of this.allElements()) {
      element.volume = this.volume;
    }
  }

  getVolume(): number {
    return this.volume;
  }

  dispose(): void {
    for (const element of this.allElements()) {
      element.srcObject = null;
      element.remove();
    }
    this.elements.clear();
    this.spare = undefined;
    this.voiceId = undefined;
  }
}
