---
"@fishaudio/agent-widget": minor
"@fishaudio/agent-widget-react-native": minor
---

Your own avatar and button image. On the web, `avatar-url` replaces the orb in the header, home screen, call screen and minimized pill, and `launcher-icon-url` fills the floating button (React: `avatarUrl`, `launcherIconUrl`). In React Native, the `avatar` and `launcherIcon` props take an image source, `require("./avatar.png")` or `{ uri }`. Both are cropped to a circle, the listening, thinking and speaking animation stays around the avatar, and a failed load falls back to the default orb or icon.
