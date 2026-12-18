# Gemini reliability update

- Primary model default: `gemini-3.5-flash-lite`
- Fallback model default: `gemini-3.8-flash`
- Backend retries transient network, 429, 5xx errors with short exponential backoff.
- Backend tries the next configured model if the current model remains unavailable.
- HTTP 400/401/403 are surfaced as credential/project permission errors; changing models cannot repair an invalid key.
- Google-side 503 capacity outages cannot be eliminated by application code. This update reduces impact but cannot guarantee availability when all configured models are overloaded.

In the project root `.env`, preserve your existing API key and JWT secret, and set:
`GEMINI_MODEL=gemini-3.5-flash-lite`
`GEMINI_FALLBACK_MODELS=gemini-3.8-flash`

Run `npm run check:gemini`, then `npm run dev`.
