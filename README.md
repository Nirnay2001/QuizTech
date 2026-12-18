# QuizTech

QuizTech is a React + Vite student quiz application with a separate Express API.

## Requirements
- Node.js 18 or newer
- npm

## Install and run
From the project root:

```bash
npm install
npm run dev
```

The development launcher starts the API on an available port beginning at `5000` and the Vite frontend on an available port beginning at `5173`. The frontend `/api` requests are proxied to the API by `vite.config.js`.

For separate terminals:

```bash
npm run dev:server
npm run dev:client
```

## Production build

```bash
npm run build
```

The production frontend is generated in `dist/`.

## Question bank validation

```bash
npm run verify:questions
```

The validator checks each available topic bank for at least 40 question stems, distinct question text, four distinct options, and a correct answer that appears among the options.

## Quiz experience

- Select a department, course, topic and question count (10/20/30/40) from the student dashboard.
- The selected count is displayed in the exam, with a one-hour countdown.
- Use the question palette to jump to any question; answers are saved as you select them.
- Answered, unanswered, review-marked and flagged states are shown separately.
- Manual submission and timer-based auto-submission both open the result page.
- Results show score, correct answers, wrong answers, skipped questions, percentage and grade.
- Certificates can be printed or saved as PDF from the browser.

## Notes
- The local Express demo stores registered accounts and API leaderboard results in memory; they reset when the API process restarts. Per-user quiz history is also kept in the browser's local storage.
- The AI Proctored label is currently a UI indicator. This project does not claim to run real webcam-based identity verification or automated proctoring.
- Before public deployment, configure a strong `JWT_SECRET`, persistent database storage, HTTPS, and appropriate privacy/consent controls.


## Basic AI Proctoring (optional webcam)

The quiz screen now includes a compact proctoring panel without changing the existing landing page, authentication, dashboard, quiz question layout, timer, or theme.

### Student-side behaviour
- Webcam is optional. It starts only after the student clicks **Enable webcam (optional)** and accepts the browser permission prompt.
- Audio is not requested or recorded. The camera preview is local to the quiz page; no video is uploaded.
- Students can turn the camera off at any time and can continue the quiz if permission is denied.
- Tab visibility changes and exiting fullscreen after entering it are logged as review events.
- Fullscreen is optional and is only requested after the student clicks its button.
- The quiz timer and existing submit flow remain unchanged.

### Backend endpoints
- `POST /api/proctoring/events` — authenticated event collection. Uses the existing `quiztech-token` JWT.
- `GET /api/proctoring/reports` — teacher-only event report. Optional filters: `?attemptId=...` or `?email=...`.

For local development, event records are stored in `server/data/proctoring-events.json` and survive a server restart. This project version does not currently connect to MongoDB, so this JSON file is the local persistence layer for proctoring events. Add `server/data/proctoring-events.json` to backups only when you intentionally want to retain the event records; do not commit real student data to Git.

### Run
From the project root:

```bash
npm install
npm run dev
```

Open the quiz, use the **Proctoring checks** panel, and test the optional webcam and fullscreen controls. To test tab detection, switch to another browser tab and return to the quiz.

## AI Learning Studio setup

The Student Dashboard's **Continue learning** button opens the built-in AI Learning Studio. It supports:
- ChatGPT-style tutoring and a study workspace
- English and Hinglish response modes
- PDF, DOCX, TXT and Markdown source uploads (maximum 12 MB)
- Topic-based learning without an uploaded document
- Study notes, summaries, flashcards and practice-question prompts
- Saved conversation history per authenticated account

### Configure Gemini

1. Copy `.env.example` to `.env` in the project root (the same folder as `package.json`).
2. Set `GEMINI_API_KEY` to your Google AI Studio API key. Keep it private; never put it in a `VITE_` variable or frontend code.
3. Optionally set `GEMINI_MODEL` (default: `gemini-2.5-flash`).
4. Restart the development server with `npm run dev`.

Uploaded source files are held in backend memory for the active server session and are not written to disk. PDF bytes are sent to Gemini as PDF input; DOCX/TXT/MD text is extracted server-side and relevant passages are supplied to the model. Restarting the backend clears active uploaded-document sessions; users can re-upload their files. Learning chat history is stored in `server/data/learning-sessions.json` for this local development build. Review your privacy notice and retention policy before production deployment.

### AI Learning API

- `POST /api/learning/upload` — authenticated document upload
- `POST /api/learning/chat` — authenticated AI tutor request
- `GET /api/learning/history` — current user's saved sessions
- `POST /api/learning/history` — save/update a learning session

All endpoints require the existing QuizTech bearer token from `quiztech-token`.


## AI Proctoring (reference-style upgrade)

The mock-exam flow now opens a pre-exam system-check screen before the timer starts. Students can choose to enable or skip the webcam. If enabled, the browser loads MediaPipe Face Detector and performs face-count checks locally in the browser; video frames are not uploaded or stored. Only status-change events (face detected/missing/multiple faces, tab changes, fullscreen exits, camera status, exam start/end) are sent to the authenticated API.

The face detector requires an internet connection on first use to load the MediaPipe JavaScript/WASM assets and the public face-detector model. If these assets cannot load, the UI explicitly reports that face detection is unavailable; the student may continue because webcam is optional.

Teachers can open **Proctoring Reports** in the dashboard (sign in with a Teacher account) to review saved events. Reports are indicators for review, not proof of misconduct. Do not use automated face/gaze signals as sole evidence of cheating.
