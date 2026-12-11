# React Native SDK

`@fishaudio/agent-react-native` adds voice calls with a Fish Audio agent to a React Native app. The call itself runs on the same code as the [Web SDK](README.md), so connection handling, transcripts, client tools and end reasons behave the same. On top of that the package handles what phones need:

- the microphone permission on Android,
- the platform audio session and routing (loudspeaker, earpiece, headsets),
- background calls: an Android foreground service and iOS background audio,
- an Expo config plugin for the native settings.

It works in Expo apps and in bare React Native apps; Expo is not required.

## Requirements

- **A native build.** WebRTC is a native module. In Expo, build with `npx expo run:ios` / `run:android` or EAS Build; Expo Go cannot run it (`expo-dev-client` is optional). Bare React Native apps build as usual, see [Bare React Native](#bare-react-native).
- **A physical device** for anything involving the microphone.
- **Your own backend** to create session tokens, or a public agent (see [Starting a session](#starting-a-session)). Do not ship an API key inside an app.
- **React Native 0.76 or later and React 18 or later.** With Expo, SDK 52 or later. On SDK 52 and 53, run the Expo CLI on Node 20.19 or later: older Node cannot load the config plugin (see [Troubleshooting](#troubleshooting)). SDK 54 and later require that Node anyway.
- **One of two LiveKit lines.** Install both LiveKit packages from the same row:

  | `@livekit/react-native` | `@livekit/react-native-webrtc` | `@livekit/react-native-expo-plugin` (Expo) |
  |---|---|---|
  | 2.12 | 144.1.x, 144.1.2 or later | 1.1 |
  | 3.2 or later | 150.2 or later | 1.2 |

  The 2.12 line is the one `@elevenlabs/react-native` uses, so an app that already ships it can keep its versions. LiveKit 3.0 and 3.1 are not supported. 3.0 needs WebRTC 144.2, which we have not tested (some apps report it breaks their build), and with 3.1's WebRTC 150.1, Android release builds fail in R8 (see [Troubleshooting](#troubleshooting)). On 3.1, upgrade both packages to 3.2 and 150.2, or move to the 2.12 line.
- **`livekit-client` 2.22.3 or later.** The client SDK needs it for Chrome 160, and an app must have only one copy installed.
- **Tested with** `livekit-client` 2.22–2.23, on iOS 26–27 and Android 17, in debug and release builds (Android release builds with R8 on):

  | App | React Native | React | LiveKit RN / WebRTC |
  |---|---|---|---|
  | Expo SDK 58 | 0.88 | 19.3 | 3.2 / 150.2 |
  | Bare | 0.88 | 19.3 | 3.2 / 150.2 |
  | Bare | 0.86 | 19.2 | 2.12 / 144.1.2 |
  | Bare | 0.76 | 18.3 | 2.12 / 144.1.2 |

  Other combinations within the ranges above should work but are untested.

## Install (Expo)

```sh
npx expo install @fishaudio/agent-react-native @livekit/react-native @livekit/react-native-webrtc \
  @livekit/react-native-expo-plugin @config-plugins/react-native-webrtc livekit-client
```

`npx expo install` adds the three config plugins to `app.json` for you. If you installed with npm or yarn instead, add them yourself:

```json
{
  "expo": {
    "plugins": [
      "@livekit/react-native-expo-plugin",
      "@config-plugins/react-native-webrtc",
      ["@fishaudio/agent-react-native", { "microphonePermission": "Talk to our assistant by voice." }]
    ]
  }
}
```

Then build the native app: `npx expo run:ios --device` or `npx expo run:android --device`. Rebuild whenever you add a package with native code. After changing a plugin or its options, run `npx expo prebuild` first: once the `ios` and `android` folders exist, `run:ios` and `run:android` do not apply plugin changes. A JavaScript reload picks up neither.

Plugin options:

| Option | Default | |
|---|---|---|
| `microphonePermission` | `"Allow $(PRODUCT_NAME) to use the microphone for voice calls."` | iOS microphone prompt text. `false` leaves `NSMicrophoneUsageDescription` alone. |
| `backgroundAudio` | `true` | Adds the iOS `audio` background mode, so calls continue in the background and with the screen locked. |

On Android nothing needs configuring: the package's manifest adds the microphone, audio and foreground-service permissions and the service itself when the app is built.

## Bare React Native

Without Expo, install the packages without the config plugins and set the native options yourself:

```sh
npm install @fishaudio/agent-react-native @livekit/react-native @livekit/react-native-webrtc livekit-client
```

- **LiveKit setup:** follow the [LiveKit React Native installation](https://github.com/livekit/client-sdk-react-native#installation) for its native setup. That replaces the two LiveKit/WebRTC config plugins. In short:
  - Android `MainApplication.kt`: `LiveKitReactNative.setup(this, AudioType.CommunicationAudioType())` in `onCreate`.
  - iOS `AppDelegate.swift`: `import livekit_react_native`, then `LivekitReactNative.setup()` in `didFinishLaunchingWithOptions`.
  - iOS `Podfile`, LiveKit 3.x only: its WebRTC pod comes from LiveKit's own spec repo, so add both sources at the top, then run `cd ios && pod install --repo-update`. Without them `pod install` fails with `None of your spec sources contain a spec satisfying the dependency: LiveKitWebRTC`. LiveKit 2.12 takes its WebRTC pod from the CocoaPods trunk and needs no extra source.

    ```ruby
    source 'https://github.com/livekit/podspecs.git'
    source 'https://cdn.cocoapods.org/'
    ```

- **iOS `Info.plist`:** add the microphone text, and the `audio` background mode so calls continue in the background:

  ```xml
  <key>NSMicrophoneUsageDescription</key>
  <string>Talk to our assistant by voice.</string>
  <key>UIBackgroundModes</key>
  <array>
    <string>audio</string>
  </array>
  ```

- **Android:** nothing to add. Autolinking registers the package's module, and its manifest brings the permissions and the foreground service.

Then build with `npx react-native run-ios` / `run-android`. The entry file is the same as [without expo-router](#set-up-the-entry-file), with `AppRegistry.registerComponent` in place of `registerRootComponent`.

## Set up the entry file

`setupFishAgent()` installs the WebRTC globals the SDK runs on. Call it before your app's modules load: put it in a file of its own and import that file first in your entry file. A call in the entry file's body is not enough, since every import in a file runs before its body. `startSession` also installs the globals if they are missing, so a forgotten call does not break calls, but code that touches WebRTC earlier would fail.

```ts
// setupFishAgent.ts
import { setupFishAgent } from "@fishaudio/agent-react-native";
setupFishAgent();
```

**With expo-router** (the default `create-expo-app` template), add an `index.ts`:

```ts
// index.ts
import "./setupFishAgent";
import "expo-router/entry";
```

and point `main` in `package.json` at it: `"main": "index.ts"`.

**Without expo-router**, import it first in your existing entry file:

```ts
// index.ts
import "./setupFishAgent";
import { registerRootComponent } from "expo";
import App from "./App";

registerRootComponent(App);
```

## Starting a session

An app starts a call in one of two ways, the same two the web SDK offers.

### From your backend (recommended)

The app asks your backend for a session token when the user starts a call. The backend calls `POST /v1/agent/sessions` with your API key and returns the response as is. [Authenticated sessions](authentication.md) has backend examples in Node and Python. The same endpoint serves web and mobile.

On a phone, two things differ from the browser:

- **`localhost` is the phone, not your computer.** During development, use your computer's LAN address, or on Android forward the port with `adb reverse tcp:3001 tcp:3001`.
- **iOS blocks plain `http://`** outside development builds. Serve the token endpoint over HTTPS.

### Public agent

An agent with public access enabled takes sessions without a key or a backend. Pass its ID:

```ts
await conversation.startSession({ agentId: "your-agent-id" });
```

If the agent has **Restrict origins** on, the server checks the request's `Origin` against the agent's allowed origins. A browser sends its page's origin by itself; a native app sends none, so pass one that is on the list:

```ts
await conversation.startSession({ agentId: "your-agent-id", origin: "https://www.example.com" });
```

Without it, a restricted agent answers `origin_forbidden`.

> **Experimental.** The `origin` option may change or be removed in a minor release: a dedicated way for apps to identify themselves may replace it.

Know what this means before shipping it:

- **Anyone with the agent ID can start sessions, billed to the agent's owner.** This is the same exposure as a public agent on a website. Restricting origins stops other websites from embedding the agent, but not scripts or apps, which can send any `Origin`. Platform rate limits (per agent and per IP) are the backstop, and per-session customization (`overrides`) only works for fields the agent allows.
- **With restricted origins, use an origin you own.** List it on the agent; it does not need to serve anything.

For a production app, especially one with signed-in users, prefer your backend: it decides who gets a token and can pass `end_user_id`.

## Quick start

```tsx
import { useAgentMessages, useConversation } from "@fishaudio/agent-react-native";
import { useRef } from "react";
import { Button, FlatList, Text, View } from "react-native";

export default function SupportCall() {
  const conversation = useConversation(
    { clientTools: { show_order: async ({ orderId }) => ({ shown: true }) } },
    { callNotification: { title: "Talking to support" } },
  );
  const messages = useAgentMessages(conversation.session);
  const attempt = useRef(0);

  const start = async () => {
    const current = ++attempt.current;
    const sessionToken = await fetch("https://api.example.com/agent-session", { method: "POST" })
      .then((r) => r.json());
    // The user hung up while the token was on its way.
    if (current !== attempt.current) return;
    await conversation.startSession({ sessionToken });
  };

  const hangUp = () => {
    attempt.current++;
    void conversation.endSession();
  };

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text>{conversation.status} · {conversation.mode}</Text>
      <Button title="Call" onPress={() => void start()} />
      <Button title="Hang up" onPress={hangUp} />
      <FlatList
        data={messages}
        keyExtractor={(m) => m.key}
        renderItem={({ item }) => <Text>{item.role}: {item.text}</Text>}
      />
    </View>
  );
}
```

`startSession` asks for the microphone on Android the first time (iOS asks on its own when capture starts), so call it from a button press.

## `useConversation(defaults?, options?)`

The [React SDK hook](react/useConversation.md) with the same arguments, return values and lifecycle, plus:

| Added | Type | Description |
|---|---|---|
| `startSession` | `(overrides?) => Promise<string>` | Also requests the Android microphone permission (rejects with `mic_permission_denied` on a no), sets up the audio session and route, and on Android starts the call's foreground service, before connecting. |
| `endSession` | `() => Promise<void>` | Also releases the audio session and stops the foreground service. Both are released as well when the agent hangs up or the connection drops. |
| `audioOutput` | `"auto" \| "speaker" \| "earpiece"` | The route you asked for (not the device currently playing, see [Limitations](#limitations)). |
| `setAudioOutput` | `(route) => Promise<void>` | Change the route, before or during a call. |

Routes:

- `auto` (default): a connected Bluetooth or wired headset, otherwise the loudspeaker.
- `speaker`: always the loudspeaker, even with a headset connected.
- `earpiece`: the phone's receiver, for holding it to the ear.

The second argument, `MobileConversationOptions`:

| Option | Default | |
|---|---|---|
| `audioOutput` | `"auto"` | Initial route. |
| `callNotification` | `{ title: "Call in progress" }` | Android: the ongoing notification shown during a call. `{ title, text }`. `false` turns off the foreground service, and the microphone is then silenced while the app is in the background. |

Everything else (`status`, `mode`, `micMuted` / `setMicMuted`, `sendUserMessage`, `interrupt`, `session`, client tools, callbacks, errors) is described in the [React SDK](react/useConversation.md), [Events](events.md), [Client tools](client-tools.md) and [Errors](errors.md) pages. `useAgentMessages` and `AgentSessionProvider` are re-exported from the React SDK and work the same way.

Not on React Native: the browser-only members of the React hook (`startAudio`, `setOutputVolume`, `setInputDevice`, `setOutputDevice`) are left out of the return value, and `useAudioLevels` and `AgentAudioVisualizer` are not exported (see [Limitations](#limitations)). `AgentSession` is exported as a type only, for `conversation.session`: start calls through `useConversation`, which also handles the permission, audio session and call service.

## Ready-made widget

For a call UI without building one, `@fishaudio/agent-widget-react-native` renders a floating button and a call panel with transcript, text input, mute and consent, like the web `<fish-agent>` widget. See [React Native widget](react-native-widget.md).

## Background calls

- **iOS:** with the `audio` background mode (on by default in the plugin), a call continues when the app goes to the background or the screen locks: the user can keep talking and hear the agent.
- **Android:** during a call the SDK runs a microphone foreground service with an ongoing notification. Android 14 and later silence an app's microphone as soon as it leaves the foreground unless such a service runs, while the agent keeps talking.
- **Google Play:** the package adds a microphone-type foreground service and its permissions to your app. Before publishing on Google Play, declare its use in Play Console as Google Play requires.
- **Android 13+ notification permission:** the notification only shows if the app holds `POST_NOTIFICATIONS`, which Android 13 and later grant at runtime. The SDK declares it but does not ask for it, so the prompt stays under your control. Without it the service still runs and background capture still works; only the notification is hidden. To show it, ask before the first call:

  ```ts
  import { PermissionsAndroid, Platform } from "react-native";

  if (Platform.OS === "android" && Platform.Version >= 33) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }
  ```

## Limitations

- **No audio levels.** React Native has no Web Audio API, so `session.getInputVolume()` / `getOutputVolume()` stay at 0, and `useAudioLevels` and `AgentAudioVisualizer` are not exported. Use `mode` to animate a speaking indicator.
- **`audioOutput` is the requested route,** not a report of the current device. Plugging in a headset in `auto` mode moves audio to it, but `audioOutput` still reads `auto`, and there is no route-change event.
- **`mode` and Chinese replies.** `speaking` follows the agent's transcript, which for Chinese replies currently arrives in one piece instead of following playback. In Chinese conversations `speaking` shows only briefly.
- **Not yet tested:** incoming phone calls interrupting a call, Bluetooth headsets, Wi-Fi/cellular handover, and reconnecting after a network drop on iOS.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Errors about a missing native module when running in Expo Go | Expo Go cannot load WebRTC. Build the app with `npx expo run:ios` / `run:android`. |
| Warning `Native module missing: background calls will lose the microphone` | The app was not rebuilt after installing the package. Rebuild the native app (`npx expo run:android` or `npx react-native run-android`). |
| `startSession` rejects with `connection_failed` ("Could not establish the realtime session") | Check that the token endpoint returned a token from `POST /v1/agent/sessions`, that it was used right away (tokens are short-lived), and that the device has network. If you call LiveKit or WebRTC APIs directly before the first call, call `setupFishAgent()` first, as in [Set up the entry file](#set-up-the-entry-file). |
| A plugin change has no effect (missing microphone text, no background audio) | Native settings only change through prebuild: run `npx expo prebuild`, then `run:ios` / `run:android` again. In bare React Native, check `Info.plist` and rebuild. |
| iOS `pod install` cannot find `LiveKitWebRTC` | The LiveKit pod sources are missing from the top of the `Podfile`, see [Bare React Native](#bare-react-native). |
| A public agent fails with `origin_forbidden` | The agent restricts origins. Pass `origin` to `startSession`, matching one of its allowed origins exactly (scheme, host and port). |
| `fetch` to your token endpoint fails on the phone | `localhost` points at the phone. Use your computer's LAN address or `adb reverse`, and HTTPS on iOS. |
| Android: the agent stops hearing the user when the app is in the background | `callNotification` is `false`, or the app was not rebuilt after installing the package, so the foreground service is missing. |
| A permission prompt about local networks or nearby devices at first launch | Debug builds look for the development server on the local network. It does not come from the call. |
| On iPhones sold in mainland China, an "Allow to use wireless data" prompt at first network use | The system asks for every new app. Choose WLAN & Cellular. |
| `ping timeout triggered` or `not found in senderGetStats()` warnings after hanging up | Harmless messages from LiveKit's teardown. To quiet LiveKit's logging: `import { setLogLevel } from "livekit-client"; setLogLevel("warn");` |
| Android release build fails in `minifyReleaseWithR8` with `Missing class livekit.org.jni_zero.JniZeroJni` | `@livekit/react-native-webrtc` 150.1 lacks a keep rule. Upgrade together to `@livekit/react-native` 3.2, `@livekit/react-native-webrtc` 150.2 and (Expo) `@livekit/react-native-expo-plugin` 1.2, or stay on the 2.12 / 144.1 line; mixing the 3.1 and 150.2 lines does not compile. Expo SDK 58 turns on R8 for release builds by default. |
| `expo prebuild` or `expo run` fails with `ERR_REQUIRE_ESM` for `@fishaudio/agent-react-native/app.plugin.js` | Expo SDK 52 and 53 load config plugins with `require()`, and the plugin is an ES module, which Node can `require()` from 20.19 (and 22.12). Run the Expo CLI on Node 20.19 or later. |
| npm reports a peer dependency conflict on `react-dom` with React 18 | It comes from LiveKit: `@livekit/react-native` 2.12 depends on `@livekit/components-react`, which asks for `react-dom`, and npm picks a React 19 one. The call does not use it. Install `react-dom` at your React version (`npm install react-dom@18`) to silence it. |
| iOS build of React Native 0.76–0.78 fails in `fmt` (`call to consteval function ... is not a constant expression`) or on a pod deployment target below 15 | Those React Native versions predate the current Xcode. In the `Podfile` `post_install`, raise every pod's `IPHONEOS_DEPLOYMENT_TARGET` to at least 15.1 and build the `fmt` pod with `CLANG_CXX_LANGUAGE_STANDARD = c++17`. Not specific to this SDK. |
| In a monorepo, odd failures after installing | Make sure only one copy of `@livekit/react-native`, `@livekit/react-native-webrtc` and `livekit-client` is installed (`npm ls @livekit/react-native @livekit/react-native-webrtc livekit-client`). A release build that crashes with `WebRTC native module not found` usually means two versions of `@livekit/react-native-webrtc`. |
