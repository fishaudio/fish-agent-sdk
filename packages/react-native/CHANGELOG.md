# @fishaudio/agent-react-native

## 1.2.0

### Minor Changes

- 2e09e31: Works with more apps: React Native 0.76 or later, React 18 or later and Expo SDK 52 or later (was 0.88, 19 and 58), and two LiveKit lines. Either `@livekit/react-native` 2.12 with `@livekit/react-native-webrtc` 144.1.x (144.1.2 or later), the versions `@elevenlabs/react-native` uses, or `@livekit/react-native` 3.2+ with `@livekit/react-native-webrtc` 150.2+ (peer ranges `^2.12.0 || >=3.2.0` and `~144.1.2 || >=150.2.0`). On Expo, pair LiveKit 2.12 with `@livekit/react-native-expo-plugin` 1.1 and 3.2 with 1.2. On Expo SDK 52 and 53, run the Expo CLI on Node 20.19 or later, which can load the ES module config plugin.

  LiveKit 3.0 and 3.1 are not supported. 3.0 needs WebRTC 144.2, which is untested, and with 3.1's WebRTC 150.1, Android release builds fail in R8 (`Missing class livekit.org.jni_zero.JniZeroJni`). If you are on 1.1.0 with LiveKit 3.1, upgrade `@livekit/react-native` to 3.2 and `@livekit/react-native-webrtc` to 150.2 together with this release, or npm reports a peer conflict.

### Patch Changes

- 9ab9ecd: Android: the call service passes the microphone foreground-service type only on Android 11 and later, where it exists. On Android 10 it was passed too, which could make the system refuse the service.
  - @fishaudio/agent-client@1.2.0
  - @fishaudio/agent-react@1.2.0

## 1.1.0

### Minor Changes

- 57aeb33: New package: React Native SDK. `useConversation` adds the microphone permission, the audio session, audio routing (`auto`, `speaker`, `earpiece`), and an Android foreground service for background calls to the React SDK hook. Includes an Expo config plugin for the iOS microphone text and background audio.

### Patch Changes

- 57aeb33: `startSession` installs the WebRTC globals itself when `setupFishAgent()` was not called, instead of failing with a bare `connection_failed`. Peer dependencies now name the versions the SDK was tested with (Expo 58, React Native 0.88, `@livekit/react-native` 3.1, `@livekit/react-native-webrtc` 150.1). New `docs/react-native.md` page.
- 57aeb33: Expo is now optional. The Android call service is a plain React Native module picked up by autolinking, so bare React Native apps can use the package; Expo apps keep the config plugin and need no changes.
- 57aeb33: Hanging up during `startSession` no longer leaves the audio session or the Android call service running, and a quick redial is not released by the cancelled start. The Android call service always enters the foreground before it stops, avoiding a crash when a call ends right after it starts. A warning is logged when the call service cannot start.
- Updated dependencies [57aeb33]
- Updated dependencies [57aeb33]
- Updated dependencies [57aeb33]
  - @fishaudio/agent-client@1.1.0
  - @fishaudio/agent-react@1.1.0
