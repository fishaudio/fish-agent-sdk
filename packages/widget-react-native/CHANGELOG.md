# @fishaudio/agent-widget-react-native

## 1.2.1

### Patch Changes

- Updated dependencies [3cf0cfe]
  - @fishaudio/agent-client@1.2.1
  - @fishaudio/agent-react-native@1.2.1

## 1.2.0

### Minor Changes

- 6a6b47b: New `@fishaudio/agent-widget-react-native`: the drop-in voice widget for React Native apps. A floating button opens a call panel with live transcript, text input, mute, consent and tool chips, the counterpart of the web `<fish-agent>` element, built on `@fishaudio/agent-react-native`'s `useConversation`. With `draggable` (React Native only, off by default), the user can drag the button and the minimized call pill; it snaps to the nearer side and keeps its place for the app's run. The web widget now shares its settings, transcript store and helpers with it through an internal package; its behavior and exports are unchanged.
- 77b98db: Your own avatar and button image. On the web, `avatar-url` replaces the orb in the header, home screen, call screen and minimized pill, and `launcher-icon-url` fills the floating button (React: `avatarUrl`, `launcherIconUrl`). In React Native, the `avatar` and `launcherIcon` props take an image source, `require("./avatar.png")` or `{ uri }`. Both are cropped to a circle, the listening, thinking and speaking animation stays around the avatar, and the default orb or icon shows until the image has loaded and comes back if it fails.

  React Native: the widget's full-screen layer now defaults to `elevation: 1000` and `zIndex: 1000`, so elevated app views (an Android `Button`, a card with a shadow) no longer draw over the panel. Pass `style` to change it.

### Patch Changes

- Updated dependencies [9ab9ecd]
- Updated dependencies [2e09e31]
  - @fishaudio/agent-react-native@1.2.0
  - @fishaudio/agent-client@1.2.0
