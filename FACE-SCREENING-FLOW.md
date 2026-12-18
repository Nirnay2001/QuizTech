# Webcam face capture flow

- The live preview shows the face-detection box and scanning animation.
- When exactly one face is detected in the box, one still frame is captured locally.
- The snapshot remains only in component memory for the current exam session; it is not uploaded or written to persistent storage.
- The visible FACE DETECTED / FACE SAVED screening rows have been removed.
- With webcam enabled, Start Exam becomes available only after the local snapshot is captured.
- Webcam remains optional; the student can start without enabling it.
- Turning the camera off clears the in-memory snapshot and screening state.
