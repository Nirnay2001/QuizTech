# QuizTech webcam preview fix

## Root cause
The old preview effect waited for `loadedmetadata` before assigning `video.srcObject`.
But the browser emits `loadedmetadata` only after a MediaStream is attached, so the
preview could remain black indefinitely.

## Changes
- Assigns `srcObject` immediately after the video element mounts.
- Waits for `loadedmetadata` and `loadeddata` after stream attachment.
- Starts face detection only after actual video frames are available.
- Prevents duplicate MediaPipe initialization.
- Displays a camera-specific error if video frames do not arrive or the camera disconnects.
- Keeps video frames local to the browser; no recording or video upload is added.

## Install
Replace these two files in the existing project:
- `components/Quiz.jsx`
- `src/App.css`

Keep `.env` unchanged. Restart from the project root:
```cmd
Ctrl + C
npm run dev
```
Open the pre-exam check, allow camera permission, and wait for the live preview.
