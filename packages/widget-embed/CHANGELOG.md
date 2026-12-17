# @fishaudio/agent-widget-embed

## 1.2.1

### Patch Changes

- 3cf0cfe: Require `livekit-client` 2.22.3 or later. Chrome 160 changes how tracks are managed, and older `livekit-client` versions can fail to play the agent's audio there. Chrome 160 reaches all users from the week of January 5, 2027; Edge, Brave and Electron apps follow as they adopt Chromium 160.

  - `@fishaudio/agent-client`: the dependency is now `^2.22.3`.
  - `@fishaudio/agent-widget-embed`: the CDN script now bundles `livekit-client` 2.26.3 (it was 2.20.0). Pages that load a pinned version need to move to this release.
  - `@fishaudio/agent-react-native`: the `livekit-client` peer is now `^2.22.3`, so the app and the client SDK share one copy. Apps on 2.20 or 2.21 run `npm install livekit-client@^2.22.3`. No other change is needed.
  - @fishaudio/agent-widget@1.2.1

## 1.2.0

### Patch Changes

- Updated dependencies [6a6b47b]
- Updated dependencies [77b98db]
- Updated dependencies [6a6b47b]
  - @fishaudio/agent-widget@1.2.0

## 1.1.0

### Patch Changes

- @fishaudio/agent-widget@1.1.0

## 1.0.0

### Major Changes

- First stable release. The public API is the one 0.4.1 shipped plus the additions in this release, nothing was removed or renamed, so upgrading from 0.4.x needs no code changes. From 1.0.0 on the packages follow semantic versioning: a breaking change arrives only in a new major version.

### Patch Changes

- Updated dependencies [66058fc]
- Updated dependencies
  - @fishaudio/agent-widget@1.0.0

## 0.4.1

### Patch Changes

- @fishaudio/agent-widget@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [1e263f5]
  - @fishaudio/agent-widget@0.4.0

## 0.3.0

### Patch Changes

- @fishaudio/agent-widget@0.3.0

## 0.2.1

### Patch Changes

- b05db7d: Republish with resolved internal dependency ranges. The 0.2.0 tarballs declared their `@fishaudio/*` dependencies with the `workspace:^` protocol, which npm cannot install; packing and publishing now go through pnpm only, and a release-time check verifies the packed manifests.
- Updated dependencies [b05db7d]
  - @fishaudio/agent-widget@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [d64ffb4]
  - @fishaudio/agent-widget@0.2.0

## 0.1.0

### Minor Changes

- Revise `SessionOverrides`: rename `voice_profile_id` to `voice_id`, add `first_message_prompt` (mutually exclusive with `first_message`), and move the language override fully into `overrides.language` — the top-level `language` request field is gone. The `language` start option still works and now folds into overrides client-side; an explicit `overrides.language` wins. Keyless (public) session creation accepts only the `language` and `voice_id` overrides.

### Patch Changes

- Updated dependencies
  - @fishaudio/agent-widget@0.1.0
