---
"@fishaudio/agent-widget": minor
"@fishaudio/agent-widget-react-native": minor
---

The widgets show the avatar stored on the agent: an image, or the orb in two colors. What the page or app sets still wins: `avatar-url` and `--fish-orb-color-*` on the web, `avatar` and `theme` in React Native. Agents without a stored avatar look the same as before.

Web: a custom `launcher-icon-url` image fills the round button. It used to be squeezed into an ellipse with the button's color showing on both sides.
