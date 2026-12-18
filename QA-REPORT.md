# QuizTech QA report

## Changes included in this ZIP
- Reworked the student dashboard with a left interactive sidebar and responsive navigation for Overview, My Results, and Leaderboard.
- Added animated welcome artwork, interactive statistic cards, learning streak, progress indicator, achievement milestones, recent attempts, and leaderboard preview.
- Preserved the existing learning-path dropdowns, question-count selector, Start Quiz flow, result history, certificate action, logout, and return-to-website navigation.
- Matched the quiz-taking interface to the landing/dashboard lavender, pink, and violet palette without changing the landing page or authentication components.
- Restyled the achievement certificate with a white landscape layout, double violet border, centered title/student/course/score/grade, certificate metadata, and print-to-PDF styling.
- Added an API root redirect to the web app so opening the backend root URL does not show Express' `Cannot GET /` response.
- Added the Rollup WASM override to avoid loading the blocked native Windows Rollup `.node` binary.

## Checks completed in this editing environment
- `node scripts/verify-questions.js`: passed for all eight banks (Java, Python, DBMS, HTML, Biology, Law, Agriculture, Engineering); each bank contains 40 distinct question stems with four distinct options and a valid keyed answer.
- JSX transpilation/syntax check passed for Dashboard.jsx, Quiz.jsx, Certificate.jsx, and App.jsx.
- ZIP contents reviewed; no `node_modules` included.

## Checks not completed
- A fresh dependency installation and Vite production build could not be rerun in this environment because npm install timed out. The previous Windows build screenshot from the user's machine showed a successful Vite production build with the WASM Rollup override, but this updated ZIP still needs `npm install` and `npm run build` on the target machine.
- Full interactive browser testing was not available here.
- The local demo API stores accounts/results in process memory; they reset when the server restarts. Browser quiz history is stored in local storage.
- The AI Proctored label is a UI indicator only; webcam-based proctoring is not implemented.


## Hourglass animation update (18 Dec 2026)
- Replaced the rotating hourglass emoji with a custom SVG hourglass.
- Added a continuous 360-degree flip cycle, animated sand levels, falling sand stream, and glow.
- Animation runs automatically while the quiz is active and adapts to the light/dark quiz theme.
- Existing countdown still triggers the single guarded quiz submission when it reaches zero.
