# OpsPilot real app walkthrough

Genuine local Ollama run persisted in a disposable PostgreSQL instance; synthetic retailer, 19.816s workflow, 4 tool calls, no new inference during recording, no executed remediation. Captured the actual rebuilt app using a browser screen recorder with genuine mouse movements and local read-only GET requests. No audio. The overlay and camera crop are editorial, not fabricated UI.

- 00:00:00.000 — A shop’s recommendations slow down. What changed?
- 00:00:03.418 — Four evidence queries. One report in 19.82 s.
- 00:00:07.997 — Repeated feature-store timeouts: 2,000 ms.
- 00:00:13.127 — p95 aggregate: min 420, average 1,155, max 2,130 ms.
- 00:00:17.418 — Deployment evidence: feature-store timeout tuning.
- 00:00:21.198 — Retrieved runbook: compare release and retry settings.
- 00:00:25.085 — 420 → 2,130 ms is min → max, not a time trend.
- 00:00:29.064 — 95% is the model’s estimate, not verified accuracy.
- 00:00:33.627 — Next: inspect timeout settings. No remediation executed.
