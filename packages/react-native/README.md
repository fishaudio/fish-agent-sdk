# @fishaudio/agent-react-native

Voice calls with [Fish Audio](https://fish.audio) agents in React Native apps. It runs the same session code as the web SDK and adds what phones need: the microphone permission, the audio session and routing (loudspeaker, earpiece, headsets), and background calls on iOS and Android.

**Full documentation:** [React Native SDK](https://docs.fish.audio/agents/deploy/react-native), covering Expo and bare React Native setup, the entry file for expo-router, session tokens, the API, background calls, limitations and troubleshooting.

## Requirements

- Expo (built natively with `npx expo run:ios` / `run:android` or EAS Build; Expo Go cannot run WebRTC) or bare React Native.
- A backend that creates session tokens with your API key (recommended), or a public agent: `startSession({ agentId })`, plus `origin` if the agent restricts origins (`origin` is experimental). Never ship the API key in the app.
- React Native 0.76 or later, React 18 or later (Expo SDK 52 or later; on SDK 52–53 run Expo on Node 20.19 or later), and one of two LiveKit lines: `@livekit/react-native` 2.12 with `@livekit/react-native-webrtc` 144.1.x, 144.1.2 or later (the versions `@elevenlabs/react-native` uses), or `@livekit/react-native` 3.2+ with `@livekit/react-native-webrtc` 150.2+. On Expo, pair them with `@livekit/react-native-expo-plugin` 1.1 or 1.2 respectively.
- Tested on iOS 26–27 and Android 17, in debug and release builds, with Expo SDK 58 / React Native 0.88 and LiveKit 3.2, and bare React Native 0.86 and 0.76 with LiveKit 2.12. The [full documentation](https://docs.fish.audio/agents/deploy/react-native#requirements) lists every tested combination.

## Install

```sh
npx expo install @fishaudio/agent-react-native @livekit/react-native @livekit/react-native-webrtc \
  @livekit/react-native-expo-plugin @config-plugins/react-native-webrtc livekit-client
```

`npx expo install` adds the config plugins to `app.json`. To set the iOS microphone prompt text, give ours an option:

```json
["@fishaudio/agent-react-native", { "microphonePermission": "Talk to our assistant by voice." }]
```

Then build: `npx expo run:ios --device` or `npx expo run:android --device`.

On Android the package adds a microphone-type foreground service (for background calls) and its permissions to your app. Before publishing on Google Play, declare its use in Play Console as Google Play requires.

Bare React Native: install the same packages without the two plugin packages, follow LiveKit's native setup, and add `NSMicrophoneUsageDescription` and the `audio` background mode to `Info.plist`. Details in the [full documentation](https://docs.fish.audio/agents/deploy/react-native#bare-react-native).

## Use

Call `setupFishAgent()` in a file of its own and import it first in your entry file, so it runs before your app's modules load. With expo-router, create `index.ts` and set `"main": "index.ts"` in `package.json`:

```ts
// setupFishAgent.ts
import { setupFishAgent } from "@fishaudio/agent-react-native";
setupFishAgent();

// index.ts
import "./setupFishAgent";
import "expo-router/entry"; // or your registerRootComponent(App) entry
```

```tsx
import { useAgentMessages, useConversation } from "@fishaudio/agent-react-native";

function SupportCall() {
  const conversation = useConversation({}, { callNotification: { title: "Talking to support" } });
  const messages = useAgentMessages(conversation.session);

  const start = async () => {
    const sessionToken = await fetch("https://api.example.com/agent-session", { method: "POST" })
      .then((r) => r.json());
    await conversation.startSession({ sessionToken });
  };
  // conversation.status, .mode, .endSession(), .setMicMuted(), .sendUserMessage(),
  // .interrupt(), .audioOutput, .setAudioOutput("auto" | "speaker" | "earpiece")
}
```

## Limitations

- No audio levels on React Native: `useAudioLevels` and `AgentAudioVisualizer` are not exported.
- `audioOutput` is the route you asked for, not the device currently playing; there is no route-change event.
- In Chinese conversations `mode` shows `speaking` only briefly, because the agent's text arrives in one piece.
- Not yet tested: incoming phone calls, Bluetooth headsets, network handover, reconnecting after a drop on iOS.
