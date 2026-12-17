---
"@fishaudio/agent-protocol": minor
"@fishaudio/agent-client": minor
"@fishaudio/agent-react": minor
"@fishaudio/agent-widget": minor
"@fishaudio/agent-widget-react-native": minor
---

A user draft that will not be finalized leaves the live transcript. A user segment that is still not final when the next user segment starts will not be finalized. Before, that draft stayed on screen until the call ended. The rule runs in the client. It needs no agent change and no new wire attribute.

- `@fishaudio/agent-client`: new `userTranscriptDiscarded` event (`{ segmentId }`, callback `onUserTranscriptDiscarded`). Remove the segment from your transcript. `getTranscript()` drops it too, and `message` never fires for it. Later interim updates for that `segmentId` are ignored. Final segments, agent segments and typed messages are never removed. If a final for a removed segment still arrives, the session puts it back in its place and emits `userTranscript` with `final: true` and `message`.
- `@fishaudio/agent-react`: `useAgentMessages` removes the entry.
- `@fishaudio/agent-widget` and `@fishaudio/agent-widget-react-native`: the transcript removes the line.
- `@fishaudio/agent-protocol`: the realtime protocol guide documents the rule. No new constant.

Agents that finalize each user segment before they open the next one never trigger the rule.
