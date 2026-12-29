---
"@fishaudio/agent-client": patch
---

Client tools now send an error reply even when the value they throw or reject with cannot be converted to text. Previously the agent could wait until the call timed out.
