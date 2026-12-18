# QuizTech AI Proctoring Upgrade

Implemented in this build:
- Pre-exam system check screen; exam timer starts only after Start Exam.
- Optional webcam consent; students may continue without camera.
- Browser-side MediaPipe face detection when camera is enabled.
- One-face / no-face / multiple-face status and transition-based event logging.
- Live webcam preview, proctoring status panel, warning counter and recent activity feed.
- Tab visibility and fullscreen exit monitoring.
- Server accepts and persists face, camera, tab, fullscreen and exam lifecycle events.
- Teacher-only Proctoring Reports dashboard section.
- Existing landing page, dashboard theme, quiz question UI, timer/hourglass and light/dark toggle retained.

Privacy and limitations:
- Camera frames are processed in the browser and are not sent to the server or saved.
- Only event metadata is sent to the API.
- Face detection requires browser camera permission and network access to load MediaPipe WASM/model assets.
- Camera remains optional. If the model cannot load, the interface marks face detection unavailable rather than pretending it is active.
- Face detection can make mistakes; events are review indicators, not proof of cheating.


## Live face-screening overlay update
- Adds a live scanning overlay and locally drawn face bounding boxes to pre-exam and in-exam webcam preview.
- Adds explicit Face Screening status (scanning / passed / no face / multiple faces / unavailable).
- Reattaches the MediaStream after the conditional webcam element mounts or the UI switches from pre-check to exam, addressing the blank webcam preview.
- The video is mirrored for a natural selfie view and the detection boxes are mirrored to remain aligned.
- This is face-presence screening, not identity verification or a guarantee of exam integrity.
