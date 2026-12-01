---
"@fishaudio/agent-widget": minor
"@fishaudio/agent-widget-react-native": minor
---

Your own avatar and button image. On the web, `avatar-url` replaces the orb in the header, home screen, call screen and minimized pill, and `launcher-icon-url` fills the floating button (React: `avatarUrl`, `launcherIconUrl`). In React Native, the `avatar` and `launcherIcon` props take an image source, `require("./avatar.png")` or `{ uri }`. Both are cropped to a circle, the listening, thinking and speaking animation stays around the avatar, and the default orb or icon shows until the image has loaded and comes back if it fails.

React Native: the widget's full-screen layer now defaults to `elevation: 1000` and `zIndex: 1000`, so elevated app views (an Android `Button`, a card with a shadow) no longer draw over the panel. Pass `style` to change it.
