---
"@fishaudio/agent-react-native": minor
---

Works with more apps: React Native 0.76 or later, React 18 or later and Expo SDK 52 or later (was 0.88, 19 and 58), and two LiveKit lines. Either `@livekit/react-native` 2.12 with `@livekit/react-native-webrtc` 144.1.x (144.1.2 or later), the versions `@elevenlabs/react-native` uses, or `@livekit/react-native` 3.2+ with `@livekit/react-native-webrtc` 150.2+ (peer ranges `^2.12.0 || >=3.2.0` and `~144.1.2 || >=150.2.0`). On Expo, pair LiveKit 2.12 with `@livekit/react-native-expo-plugin` 1.1 and 3.2 with 1.2. On Expo SDK 52 and 53, run the Expo CLI on Node 20.19 or later, which can load the ES module config plugin.

LiveKit 3.0 and 3.1 are not supported. 3.0 needs WebRTC 144.2, which is untested, and with 3.1's WebRTC 150.1, Android release builds fail in R8 (`Missing class livekit.org.jni_zero.JniZeroJni`). If you are on 1.1.0 with LiveKit 3.1, upgrade `@livekit/react-native` to 3.2 and `@livekit/react-native-webrtc` to 150.2 together with this release, or npm reports a peer conflict.
