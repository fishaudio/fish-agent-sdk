---
"@fishaudio/agent-client": patch
"@fishaudio/agent-react-native": patch
"@fishaudio/agent-widget-embed": patch
---

Require `livekit-client` 2.22.3 or later. Chrome 160 changes how tracks are managed, and older `livekit-client` versions can fail to play the agent's audio there. Chrome 160 reaches all users from the week of January 5, 2027; Edge, Brave and Electron apps follow as they adopt Chromium 160.

- `@fishaudio/agent-client`: the dependency is now `^2.22.3`.
- `@fishaudio/agent-widget-embed`: the CDN script now bundles `livekit-client` 2.26.3 (it was 2.20.0). Pages that load a pinned version need to move to this release.
- `@fishaudio/agent-react-native`: the `livekit-client` peer is now `^2.22.3`, so the app and the client SDK share one copy. Apps on 2.20 or 2.21 run `npm install livekit-client@^2.22.3`. No other change is needed.
