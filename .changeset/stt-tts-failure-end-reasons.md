---
"@fishaudio/agent-protocol": minor
"@fishaudio/agent-client": minor
---

`session.ended` and `EndReason` gain `stt_failure` and `tts_failure`: speech recognition or speech synthesis failed and the runtime closed the session. An earlier client ignores the new values and reports `agent_hangup`, as it did before.
