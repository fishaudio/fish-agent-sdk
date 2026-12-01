---
"@fishaudio/agent-react-native": minor
---

Works with more apps: React Native 0.76 or later, React 18 or later and Expo SDK 52 or later (was 0.88, 19 and 58), and two LiveKit lines. Either `@livekit/react-native` 2.12 with `@livekit/react-native-webrtc` 144.1.2 or later 144.x, the versions `@elevenlabs/react-native` uses, or `@livekit/react-native` 3.2+ with `@livekit/react-native-webrtc` 150.2+ (peer ranges `^2.12.0 || >=3.2.0` and `^144.1.2 || >=150.2.0`). LiveKit 3.0 and 3.1 stay out: with WebRTC 150.1, Android release builds fail in R8 (`Missing class livekit.org.jni_zero.JniZeroJni`). On Expo, pair LiveKit 2.12 with `@livekit/react-native-expo-plugin` 1.1 and 3.2 with 1.2.
