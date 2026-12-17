import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (payload: never) => void;

const { fetchRemoteConfig } = vi.hoisted(() => ({ fetchRemoteConfig: vi.fn(async (): Promise<unknown> => null) }));
const { conversation } = vi.hoisted(() => {
  const conversation = {
    startCalls: [] as Array<Record<string, unknown>>,
    /** Resolves or rejects the pending startSession. */
    settle: undefined as undefined | ((outcome: { id?: string; error?: unknown }) => void),
    sent: [] as string[],
    ended: 0,
    micMuted: false,
    rerender: undefined as undefined | (() => void),
    /** The callbacks of the last started session, to play events through. */
    callbacks(): Record<string, Handler> {
      const last = conversation.startCalls.at(-1);
      return (last?.callbacks ?? {}) as Record<string, Handler>;
    },
  };
  return { conversation };
});

vi.mock("react-native", async () => {
  const React = await import("react");
  const h = React.createElement;
  const a11y = (props: Record<string, unknown>) => ({
    "aria-label": props.accessibilityLabel as string | undefined,
    role: props.accessibilityRole === "alert" ? "alert" : undefined,
  });
  const host =
    (tag: string) =>
    ({ children, ...props }: Record<string, unknown> & { children?: unknown }) =>
      h(tag, a11y(props), children as never);
  const Pressable = ({ children, onPress, disabled, ...props }: Record<string, unknown>) =>
    h(
      "button",
      { ...a11y(props), onClick: onPress as () => void, disabled: disabled as boolean },
      (typeof children === "function" ? (children as (s: unknown) => unknown)({ pressed: false }) : children) as never,
    );
  const Text = ({ children, onPress, ...props }: Record<string, unknown>) =>
    h("span", { ...a11y(props), onClick: onPress as () => void }, children as never);
  const TextInput = ({ value, placeholder, onChangeText, onSubmitEditing, editable }: Record<string, unknown>) =>
    h("input", {
      value: value as string,
      placeholder: placeholder as string,
      disabled: editable === false,
      onChange: (event: { target: { value: string } }) => (onChangeText as (t: string) => void)(event.target.value),
      onKeyDown: (event: { key: string }) => event.key === "Enter" && (onSubmitEditing as () => void)(),
    });
  const ScrollView = React.forwardRef(({ children }: { children?: unknown }, ref) => {
    React.useImperativeHandle(ref, () => ({ scrollToEnd: () => undefined }));
    return h("div", null, children as never);
  });
  class Value {
    setValue() {}
    interpolate() {
      return 0;
    }
  }
  const Image = ({
    source,
    onLoad,
    onError,
  }: {
    source: number | { uri: string };
    onLoad?: () => void;
    onError?: () => void;
  }) => h("img", { "data-src": typeof source === "number" ? `asset:${source}` : source.uri, alt: "", onLoad, onError });
  return {
    View: host("div"),
    Image,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    KeyboardAvoidingView: host("div"),
    Animated: {
      View: host("div"),
      Value,
      ValueXY: class {
        x = new Value();
        y = new Value();
        setValue() {}
        getTranslateTransform() {
          return [];
        }
      },
      event: () => () => undefined,
      loop: () => ({ start() {}, stop() {} }),
      timing: () => ({}),
    },
    Easing: { linear: (t: number) => t, ease: (t: number) => t, out: (f: unknown) => f, inOut: (f: unknown) => f },
    StyleSheet: { create: <T,>(styles: T) => styles, absoluteFill: {}, hairlineWidth: 1 },
    Platform: { OS: "ios", select: (choices: Record<string, unknown>) => choices.ios ?? choices.default },
    AccessibilityInfo: {
      isReduceMotionEnabled: async () => true,
      addEventListener: () => ({ remove() {} }),
    },
    BackHandler: { addEventListener: () => ({ remove() {} }) },
    PanResponder: { create: () => ({ panHandlers: {} }) },
    Linking: { openURL: async () => undefined },
    PermissionsAndroid: {
      PERMISSIONS: { RECORD_AUDIO: "mic" },
      RESULTS: { GRANTED: "granted" },
      check: async () => true,
      request: async () => "granted",
    },
    useColorScheme: () => "light",
    useWindowDimensions: () => ({ width: 390, height: 844 }),
  };
});

vi.mock("react-native-svg", async () => {
  const React = await import("react");
  const stub = () => null;
  const group = ({ children }: { children?: unknown }) => React.createElement("g", null, children as never);
  return {
    // Only the named Svg: the default import breaks the CommonJS build (see scripts/check-publish-manifests.mjs).
    Svg: ({ children }: { children?: unknown }) => React.createElement("svg", null, children as never),
    Path: stub,
    Line: stub,
    Polyline: stub,
    Circle: stub,
    Defs: group,
    RadialGradient: group,
    Stop: ({ stopColor }: { stopColor?: string }) => React.createElement("stop", { "data-color": stopColor }),
  };
});

vi.mock("@fishaudio/agent-react-native", async () => {
  const React = await import("react");
  return {
    useConversation: () => {
      const [, setTick] = React.useState(0);
      conversation.rerender = () => setTick((n) => n + 1);
      return {
        status: "idle",
        mode: "listening",
        micMuted: conversation.micMuted,
        startSession: (options: Record<string, unknown>) => {
          conversation.startCalls.push(options);
          return new Promise<string>((resolve, reject) => {
            conversation.settle = ({ id, error }) => (error ? reject(error) : resolve(id ?? "sess-1"));
          });
        },
        endSession: async () => {
          conversation.ended += 1;
        },
        sendUserMessage: (text: string) => void conversation.sent.push(text),
        sendUserActivity: () => undefined,
        setMicMuted: async (muted: boolean) => {
          conversation.micMuted = muted;
          conversation.rerender?.();
        },
      };
    },
  };
});

vi.mock("@fishaudio/agent-widget-shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@fishaudio/agent-widget-shared")>();
  return { ...actual, fetchRemoteConfig };
});

import { DEFAULT_TEXTS, FishAgentWidget } from "../index.js";

const flush = () => act(async () => {});

function openPanel() {
  fireEvent.click(screen.getByLabelText(DEFAULT_TEXTS.openLabel));
}

beforeEach(() => {
  conversation.startCalls = [];
  conversation.settle = undefined;
  conversation.sent = [];
  conversation.ended = 0;
  conversation.micMuted = false;
  fetchRemoteConfig.mockResolvedValue(null);
});

afterEach(cleanup);

describe("FishAgentWidget", () => {
  it("starts a voice call with the public agent options and the app's tools", async () => {
    const tool = vi.fn();
    const onCall = vi.fn((options: Record<string, unknown>) => {
      options.dynamicVariables = { plan: "pro" };
    });
    const onConnect = vi.fn();
    render(
      <FishAgentWidget agentId="agent_1" origin="https://example.com" clientTools={{ tool }} onCall={onCall} onConnect={onConnect} />,
    );
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();

    const options = conversation.startCalls[0]!;
    expect(options).toMatchObject({
      microphone: true,
      agentId: "agent_1",
      origin: "https://example.com",
      clientTools: { tool },
      dynamicVariables: { plan: "pro" },
    });
    expect(onCall).toHaveBeenCalledOnce();
    expect(fetchRemoteConfig).toHaveBeenCalledWith(undefined, "agent_1", "https://example.com");

    await act(async () => conversation.settle!({ id: "sess-9" }));
    expect(onConnect).toHaveBeenCalledWith({ sessionId: "sess-9" });
    expect(screen.getByLabelText(DEFAULT_TEXTS.endCallLabel)).toBeTruthy();
  });

  it("asks for consent before the first call and remembers it in the given storage", async () => {
    const storage = { getItem: vi.fn(async () => null), setItem: vi.fn() };
    render(<FishAgentWidget agentId="agent_1" consent consentStorage={storage} />);
    await flush();
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    expect(conversation.startCalls).toHaveLength(0);
    expect(screen.getByText(DEFAULT_TEXTS.consentTitle)).toBeTruthy();

    fireEvent.click(screen.getByText(DEFAULT_TEXTS.consentAgree));
    await flush();
    expect(storage.setItem).toHaveBeenCalledWith("fish-agent-consent", "accepted");
    expect(conversation.startCalls).toHaveLength(1);
  });

  it("remembers consent without storage after the widget remounts", async () => {
    const first = render(<FishAgentWidget agentId="agent_1" consent consentKey="consent-remount" />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.consentAgree));
    await flush();
    expect(conversation.startCalls).toHaveLength(1);
    first.unmount();

    conversation.startCalls = [];
    render(<FishAgentWidget agentId="agent_1" consent consentKey="consent-remount" />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    expect(screen.queryByText(DEFAULT_TEXTS.consentTitle)).toBeNull();
    expect(conversation.startCalls).toHaveLength(1);
  });

  it("skips consent when the storage already holds the answer", async () => {
    const storage = { getItem: vi.fn(async () => "accepted"), setItem: vi.fn() };
    render(<FishAgentWidget agentId="agent_1" consent consentKey="consent-stored" consentStorage={storage} />);
    await flush();
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    expect(conversation.startCalls).toHaveLength(1);
  });

  it("starts a text chat without the microphone and sends the first message once live", async () => {
    render(<FishAgentWidget agentId="agent_1" />);
    openPanel();
    const input = screen.getByPlaceholderText(DEFAULT_TEXTS.composerPlaceholder);
    fireEvent.change(input, { target: { value: "hello" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await flush();

    expect(conversation.startCalls[0]).toMatchObject({ microphone: false });
    expect(screen.getByText("hello")).toBeTruthy(); // echoed while connecting
    expect(conversation.sent).toEqual([]);
    await act(async () => conversation.settle!({}));
    expect(conversation.sent).toEqual(["hello"]);
  });

  it("shows nothing when the user hangs up while connecting", async () => {
    const onError = vi.fn();
    render(<FishAgentWidget agentId="agent_1" onError={onError} />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    fireEvent.click(screen.getByLabelText(DEFAULT_TEXTS.endCallLabel));
    const abort = Object.assign(new Error("Conversation start was cancelled by endSession"), { name: "AbortError" });
    await act(async () => conversation.settle!({ error: abort }));

    expect(conversation.ended).toBe(1);
    expect(onError).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(DEFAULT_TEXTS.startVoice)).toBeTruthy(); // back home
  });

  it("maps start errors to the mobile wording and reports them", async () => {
    const onError = vi.fn();
    render(<FishAgentWidget agentId="agent_1" onError={onError} />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    await act(async () =>
      conversation.settle!({ error: Object.assign(new Error("forbidden"), { code: "origin_forbidden" }) }),
    );

    expect(screen.getByRole("alert").textContent).toBe("This app isn't allowed to talk to this agent.");
    expect(onError).toHaveBeenCalledWith({ code: "origin_forbidden", message: "forbidden" });
  });

  it("shows no banner for a client tool failure but reports it", async () => {
    const onError = vi.fn();
    render(<FishAgentWidget agentId="agent_1" onError={onError} />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    await act(async () => conversation.settle!({}));
    const callbacks = conversation.callbacks();
    const toolError = Object.assign(new Error('Client tool "get_device_info" is not registered'), { code: "tool_failed" });
    await act(async () => callbacks.onError!(toolError as never));
    expect(screen.queryByText(DEFAULT_TEXTS.errorConnection)).toBeNull();
    expect(onError).toHaveBeenCalledWith({ code: "tool_failed", message: 'Client tool "get_device_info" is not registered' });

    const lost = Object.assign(new Error("lost"), { code: "provider_error", recovered: false });
    await act(async () => callbacks.onError!(lost as never));
    expect(screen.getByText(DEFAULT_TEXTS.errorConnection)).toBeTruthy();
  });

  it("streams the transcript through the session callbacks and adds a divider when the call ends", async () => {
    const onDisconnect = vi.fn();
    render(<FishAgentWidget agentId="agent_1" onDisconnect={onDisconnect} />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    const callbacks = conversation.callbacks();
    // Delivered before startSession resolves: nothing may be lost.
    await act(async () => callbacks.onAgentResponseDelta!({ segmentId: "a1", text: "Hi" } as never));
    await act(async () => conversation.settle!({}));
    await act(async () => callbacks.onAgentResponse!({ segmentId: "a1", text: "Hi there" } as never));
    expect(screen.getByText("Hi there")).toBeTruthy();

    await act(async () => callbacks.onDisconnect!({ reason: "agent_left" } as never));
    expect(onDisconnect).toHaveBeenCalledWith({ reason: "agent_left" });
    expect(screen.getByText(`${DEFAULT_TEXTS.endedDividerLabel} · 0:00`)).toBeTruthy();
    expect(screen.getByText(DEFAULT_TEXTS.restartVoice)).toBeTruthy();
  });

  it("keeps the app's own session callbacks working", async () => {
    const onUserTranscript = vi.fn();
    render(
      <FishAgentWidget
        agentId="agent_1"
        onCall={(options) => {
          options.callbacks = { onUserTranscript };
        }}
      />,
    );
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    await act(async () => conversation.settle!({}));
    const payload = { segmentId: "u1", text: "yo", final: true };
    await act(async () => conversation.callbacks().onUserTranscript!(payload as never));
    expect(onUserTranscript).toHaveBeenCalledWith(payload);
    expect(screen.getByText("yo")).toBeTruthy();
  });

  it("toggles the microphone from the header pill", async () => {
    render(<FishAgentWidget agentId="agent_1" />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    await act(async () => conversation.settle!({}));
    fireEvent.click(screen.getByLabelText(DEFAULT_TEXTS.muteLabel));
    await flush();
    expect(conversation.micMuted).toBe(true);
    expect(screen.getByLabelText(DEFAULT_TEXTS.unmuteLabel)).toBeTruthy();
  });

  it("shows the app's launcher icon and avatar, and falls back when they fail to load", async () => {
    const { container } = render(
      <FishAgentWidget agentId="agent_1" avatar={{ uri: "https://cdn.example.com/a.png" }} launcherIcon={7} />,
    );
    const fab = screen.getByLabelText(DEFAULT_TEXTS.openLabel);
    expect(fab.querySelector("img")?.getAttribute("data-src")).toBe("asset:7");
    // The default icon stays until the image has loaded, so the button is never blank.
    expect(fab.querySelector("svg")).not.toBeNull();
    fireEvent.load(fab.querySelector("img")!);
    expect(fab.querySelector("svg")).toBeNull();

    openPanel();
    const avatars = container.querySelectorAll('img[data-src="https://cdn.example.com/a.png"]');
    expect(avatars.length).toBeGreaterThan(0);
    for (const avatar of avatars) {
      fireEvent.error(avatar);
    }
    expect(container.querySelector('img[data-src="https://cdn.example.com/a.png"]')).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("keeps the orb until the avatar has loaded", () => {
    const { container } = render(<FishAgentWidget agentId="agent_1" avatar={{ uri: "https://cdn.example.com/b.png" }} />);
    openPanel();
    const svgs = container.querySelectorAll("svg").length;
    for (const avatar of container.querySelectorAll('img[data-src="https://cdn.example.com/b.png"]')) {
      fireEvent.load(avatar);
    }
    // The header and home orbs give way to the avatar; the icons stay.
    expect(container.querySelectorAll("svg").length).toBe(svgs - 2);
  });

  const orbColors = (container: HTMLElement) =>
    [...container.querySelectorAll("stop")].slice(0, 2).map((stop) => stop.getAttribute("data-color"));

  it("shows the image stored on the agent, under the app's own", async () => {
    fetchRemoteConfig.mockResolvedValue({ avatar: { type: "image", url: "https://cdn.example.com/stored.png" } });
    const { container, rerender } = render(<FishAgentWidget agentId="agent_1" />);
    await flush();
    openPanel();
    expect(container.querySelector('img[data-src="https://cdn.example.com/stored.png"]')).not.toBeNull();
    rerender(<FishAgentWidget agentId="agent_1" avatar={{ uri: "https://cdn.example.com/app.png" }} />);
    expect(container.querySelector('img[data-src="https://cdn.example.com/stored.png"]')).toBeNull();
    expect(container.querySelector('img[data-src="https://cdn.example.com/app.png"]')).not.toBeNull();
  });

  it("applies the stored orb colors, under the app's theme", async () => {
    fetchRemoteConfig.mockResolvedValue({ avatar: { type: "orb", color_1: "#ff6600", color_2: "#003399" } });
    const { container, rerender } = render(<FishAgentWidget agentId="agent_1" />);
    await flush();
    openPanel();
    expect(orbColors(container)).toEqual(["#ff6600", "#003399"]);
    rerender(<FishAgentWidget agentId="agent_1" theme={{ orbColor1: "#111111" }} />);
    expect(orbColors(container)).toEqual(["#111111", "#003399"]);
  });

  it("keeps the default orb for an agent without a stored avatar", async () => {
    fetchRemoteConfig.mockResolvedValue({ agent_name: "Aria", avatar: null });
    const { container } = render(<FishAgentWidget agentId="agent_1" />);
    await flush();
    openPanel();
    expect(orbColors(container)).toEqual(["#7cc4ff", "#0a3f8f"]);
    expect(container.querySelector("img")).toBeNull();
  });

  it("falls back to the default launcher icon when the image fails", () => {
    render(<FishAgentWidget agentId="agent_1" launcherIcon={{ uri: "https://cdn.example.com/broken.png" }} />);
    const fab = screen.getByLabelText(DEFAULT_TEXTS.openLabel);
    fireEvent.error(fab.querySelector("img")!);
    expect(fab.querySelector("img")).toBeNull();
    expect(fab.querySelector("svg")).not.toBeNull();
  });

  it("uses the session token provider for private agents", async () => {
    const token = { session_id: "s", livekit_url: "wss://x", livekit_token: "t" };
    render(<FishAgentWidget sessionTokenProvider={async () => token as never} agentId="ignored" />);
    openPanel();
    fireEvent.click(screen.getByText(DEFAULT_TEXTS.startVoice));
    await flush();
    expect(conversation.startCalls[0]).toMatchObject({ sessionToken: token });
    expect(conversation.startCalls[0]!.agentId).toBeUndefined();
  });
});
