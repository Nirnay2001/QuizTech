# QuizTech AI Learning Studio implementation

## Added
- Student dashboard `Continue learning` now opens a dedicated AI Learning Studio screen.
- Existing Home/landing page, authentication screen, quiz screen, quiz dashboard layout and theme state are retained.
- AI Studio supports general chat without requiring a document or topic, and optionally supports document/topic-grounded learning. It includes a ChatGPT-style conversation view, learning-tools sidebar, topic input, document upload, English/Hinglish selector, study-notes/flashcards/practice-quiz prompt modes, and saved session history.
- Backend endpoints are protected by the existing JWT authentication middleware.
- PDF, DOCX, TXT and Markdown uploads are accepted up to 12 MB. PDF files are passed to Gemini as PDF input; DOCX text is extracted with Node's built-in ZIP/zlib support; TXT/MD are read as UTF-8.
- Document bytes/text are kept in server memory for the active process and are not written to disk. Learning conversation history is stored in `server/data/learning-sessions.json`.
- Gemini API credentials are read server-side from `.env` (`GEMINI_API_KEY` or `GOOGLE_API_KEY`).

## Required setup
1. Copy `.env.example` to `.env` in the project root.
2. Add a valid Google Gemini API key to `GEMINI_API_KEY`.
3. Run `npm install` if dependencies are not installed, then `npm run dev`.
4. Log in, click **Continue learning**, ask a general question without a source, or optionally upload a document / enter a topic for focused learning.

## Validation performed
- `node --check server/index.js` passed.
- TypeScript JSX parser syntax checks passed for `components/AIStudio.jsx`, `components/Dashboard.jsx`, and `src/App.jsx`.
- Full Vite production build and live Gemini API test were not run in this environment because npm dependency installation timed out and no user API key is available here.

## Notes
- Uploaded document sessions are process-memory only. After a backend restart, re-upload the source document to continue asking document-specific questions.
- PDF document bytes are submitted to Gemini with each turn in this basic implementation. For larger scale production use, move documents to secure object storage and implement chunked retrieval/vector search, rate limits, retention controls, and stronger database-backed user/session management.
