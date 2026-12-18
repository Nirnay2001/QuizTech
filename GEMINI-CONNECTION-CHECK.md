# Gemini connection diagnostic

1. Keep the real API key only in `QuizTech/.env` (same folder as `package.json`).
2. Use a NEW key generated in Google AI Studio. The key shown in a previous screenshot must be revoked.
3. Put it on one line: `GEMINI_API_KEY=your_new_key` (no placeholder, no extra text).
4. In `D:\\QuizTech`, run `npm run check:gemini`. The script hides the key and tests Google's API directly.
5. If it says SUCCESS, run `npm run dev`. If it reports HTTP 400/401, the key itself is invalid/revoked; code cannot repair an invalid credential. If 403, check project/API restrictions; if 429, check quota.
6. Never commit `.env` or share the key. Keep `.env` in `.gitignore`.
