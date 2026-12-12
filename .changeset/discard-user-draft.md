---
"@fishaudio/agent-protocol": minor
"@fishaudio/agent-client": minor
"@fishaudio/agent-react": minor
"@fishaudio/agent-widget": minor
"@fishaudio/agent-widget-react-native": minor
---

Retracted user drafts leave the live transcript. The agent can now retract an interim user segment that will never become final, such as a fragment of its own voice picked up by the microphone, a short backchannel, or a recognizer restart. Before, that draft stayed on screen until the call ended.

- `@fishaudio/agent-client`: new `userTranscriptDiscarded` event (`{ segmentId }`, callback `onUserTranscriptDiscarded`). Remove the segment from your transcript. `getTranscript()` drops it too, `message` never fires for it, and later updates for that `segmentId` are ignored. Segments that already arrived with `final: true` are never retracted.
- `@fishaudio/agent-react`: `useAgentMessages` removes the retracted entry.
- `@fishaudio/agent-widget` and `@fishaudio/agent-widget-react-native`: the transcript removes the retracted line.
- `@fishaudio/agent-protocol`: new `TRANSCRIPTION_DISCARDED_ATTRIBUTE` (`fish.transcription_discarded`) on `lk.transcription` text streams. See the realtime protocol guide.

Agents that do not send retractions keep today's behavior.
