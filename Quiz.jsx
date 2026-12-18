import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { questionBank } from '../data/questions.js';
import '../data/expandQuestionBank.js';

const aliases = {
  'Digital Electronics':'Engineering', Circuits:'Engineering', 'Engineering Mechanics':'Engineering', Thermodynamics:'Engineering',
  'Structural Engineering':'Engineering', Surveying:'Engineering', Anatomy:'Biology', Physiology:'Biology',
  'Nursing Fundamentals':'Biology', 'Patient Care':'Biology', 'Constitutional Law':'Law', 'Criminal Law':'Law',
  'General Knowledge':'Law', Agronomy:'Agriculture', Horticulture:'Agriculture', 'Soil Science':'Agriculture',
  'Computer Science Engineering':'Java', BCA:'Java', 'BSc Computer Science':'Python', MCA:'DBMS',
  'Medical Science':'Biology', Nursing:'Biology', Biotechnology:'Biology', Physiotherapy:'Biology',
  LLB:'Law', 'BA LLB':'Law', 'Criminal Justice':'Law', 'BSc Agriculture':'Agriculture',
  'Electrical Engineering':'Engineering','Mechanical Engineering':'Engineering','Civil Engineering':'Engineering'
};
const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
};

export default function Quiz({ userData, onFinish, onHome, dark = false, setDark = () => {} }) {
  const sourceKey = questionBank[userData?.topic] ? userData.topic : aliases[userData?.topic] || (questionBank[userData?.department] ? userData.department : 'Java');
  const all = questionBank[sourceKey] || questionBank.Java;
  const requested = Number(userData?.questionCount) || 10;
  const questions = useMemo(() => {
    const seen = new Set();
    const distinct = all.filter(q => {
      const key = String(q.question || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key); return true;
    });
    return shuffle(distinct).slice(0, Math.min(requested, distinct.length));
  }, [sourceKey, requested]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState(() => Array(questions.length).fill(null));
  const [marked, setMarked] = useState(() => Array(questions.length).fill(false));
  const [flagged, setFlagged] = useState(() => Array(questions.length).fill(false));
  const [seconds, setSeconds] = useState(60 * 60);
  const [showSubmit, setShowSubmit] = useState(false);
  const answersRef = useRef(answers);
  const markedRef = useRef(marked);
  const finishedRef = useRef(false);
  const cameraRef = useRef(null);
  const streamRef = useRef(null);
  const attemptIdRef = useRef(globalThis.crypto?.randomUUID?.() || `qt-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const [cameraStatus, setCameraStatus] = useState('optional');
  const [cameraError, setCameraError] = useState('');
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [fullscreenActive, setFullscreenActive] = useState(Boolean(document.fullscreenElement));
  const [fullscreenUsed, setFullscreenUsed] = useState(false);
  const [proctorEvents, setProctorEvents] = useState([]);
  const [proctorWarnings, setProctorWarnings] = useState(0);
  const [showCameraPreview, setShowCameraPreview] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [faceStatus, setFaceStatus] = useState('optional');
  const [faceCount, setFaceCount] = useState(0);
  const [faceBoxes, setFaceBoxes] = useState([]);
  const [faceScreening, setFaceScreening] = useState('not-started');
  const [faceSaved, setFaceSaved] = useState(false);
  const faceCaptureRef = useRef(null);
  const videoAttachVersionRef = useRef(0);
  const [faceModelStatus, setFaceModelStatus] = useState('not-loaded');
  const [systemOnline, setSystemOnline] = useState(navigator.onLine);
  const faceDetectorRef = useRef(null);
  const faceModelLoadingRef = useRef(false);
  const faceLoopRef = useRef(null);
  const lastFaceStateRef = useRef('optional');
  const logProctorEvent = useCallback((eventType, detail = '') => {
    const event = { attemptId: attemptIdRef.current, eventType, detail, occurredAt: new Date().toISOString(), studentName: userData?.username || 'Student', studentEmail: userData?.email || '' };
    setProctorEvents(old => [...old, event]);
    if (['TAB_SWITCH', 'FULLSCREEN_EXIT', 'FACE_NOT_DETECTED', 'MULTIPLE_FACES'].includes(eventType)) setProctorWarnings(old => old + 1);
    fetch('/api/proctoring/events', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(localStorage.getItem('quiztech-token') ? { Authorization: `Bearer ${localStorage.getItem('quiztech-token')}` } : {}) }, body: JSON.stringify(event) }).catch(() => {});
  }, [userData?.username, userData?.email]);
  const stopFaceDetection = useCallback(() => {
    if (faceLoopRef.current) window.clearInterval(faceLoopRef.current);
    faceLoopRef.current = null;
    faceDetectorRef.current?.close?.();
    faceDetectorRef.current = null;
  }, []);
  const startFaceDetection = useCallback(async (videoElement) => {
    if (faceDetectorRef.current || faceModelLoadingRef.current) return;
    faceModelLoadingRef.current = true;
    setFaceModelStatus('loading');
    setFaceStatus('checking');
    try {
      // MediaPipe runs in the browser; frames are processed locally and are not uploaded.
      const vision = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
      const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const detector = await vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite', delegate: 'CPU' },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.55
      });
      faceDetectorRef.current = detector;
      setFaceModelStatus('ready');
      setFaceScreening('scanning');
      if (faceLoopRef.current) window.clearInterval(faceLoopRef.current);
      let noFaceFrames = 0;
      let multipleFrames = 0;
      faceLoopRef.current = window.setInterval(() => {
        const video = cameraRef.current || videoElement;
        if (!video || video.readyState < 2 || !faceDetectorRef.current) return;
        try {
          const result = faceDetectorRef.current.detectForVideo(video, performance.now());
          const detections = result.detections || [];
          const count = detections.length;
          const width = video.videoWidth || 1;
          const height = video.videoHeight || 1;
          const boxes = detections.map((detection) => {
            const box = detection.boundingBox;
            if (!box) return null;
            return {
              x: Math.max(0, (box.originX / width) * 100),
              y: Math.max(0, (box.originY / height) * 100),
              width: Math.min(100, (box.width / width) * 100),
              height: Math.min(100, (box.height / height) * 100)
            };
          }).filter(Boolean);
          setFaceBoxes(boxes);
          setFaceCount(count);
          if (count === 0) { noFaceFrames++; multipleFrames = 0; }
          else if (count > 1) { multipleFrames++; noFaceFrames = 0; }
          else { noFaceFrames = 0; multipleFrames = 0; }
          let next = count === 0 ? 'missing' : count > 1 ? 'multiple' : 'detected';
          if (noFaceFrames >= 3) next = 'missing';
          else if (multipleFrames >= 2) next = 'multiple';
          else if (count === 1) next = 'detected';
          else next = lastFaceStateRef.current === 'missing' || lastFaceStateRef.current === 'multiple' ? lastFaceStateRef.current : 'checking';
          if (next !== lastFaceStateRef.current) {
            lastFaceStateRef.current = next;
            setFaceStatus(next);
            setFaceScreening(next === 'detected' ? 'passed' : next === 'missing' ? 'no-face' : next === 'multiple' ? 'multiple-faces' : 'scanning');
            if (next === 'detected' && !faceCaptureRef.current) {
              // Capture one frame locally when exactly one face is detected.
              // Keep it in memory for this exam session only; never upload or persist it.
              try {
                const video = cameraRef.current || videoElement;
                if (video?.videoWidth && video?.videoHeight) {
                  const canvas = document.createElement('canvas');
                  canvas.width = video.videoWidth;
                  canvas.height = video.videoHeight;
                  const context = canvas.getContext('2d');
                  context?.drawImage(video, 0, 0, canvas.width, canvas.height);
                  faceCaptureRef.current = context ? canvas.toDataURL('image/jpeg', 0.82) : null;
                }
              } catch (captureError) {
                console.warn('Local face snapshot could not be captured:', captureError);
              }
              setFaceSaved(Boolean(faceCaptureRef.current));
            }
            if (next === 'missing') logProctorEvent('FACE_NOT_DETECTED', 'No face detected in the optional webcam preview.');
            else if (next === 'multiple') logProctorEvent('MULTIPLE_FACES', `${count} faces detected in the optional webcam preview.`);
            else if (next === 'detected') logProctorEvent('FACE_DETECTED', 'One face detected.');
          }
        } catch (error) {
          console.warn('Face detection frame failed:', error);
        }
      }, 850);
    } catch (error) {
      console.warn('Face detection could not initialize:', error);
      setFaceModelStatus('unavailable');
      setFaceStatus('unavailable');
      setFaceScreening('unavailable');
      logProctorEvent('FACE_MODEL_UNAVAILABLE', 'Face detection model could not load. Camera preview remains available.');
    } finally {
      faceModelLoadingRef.current = false;
    }
  }, [logProctorEvent]);
  const enableCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) { setCameraStatus('unavailable'); setCameraError('Camera access is not supported by this browser or connection.'); logProctorEvent('CAMERA_UNAVAILABLE', 'getUserMedia is unavailable'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraEnabled(true);
      setCameraStatus('active');
      setCameraError('');
      setShowCameraPreview(true);
      setFaceScreening('scanning');
      logProctorEvent('CAMERA_ENABLED', 'Student enabled optional webcam');
    } catch (error) {
      setCameraEnabled(false);
      setCameraStatus('denied');
      const message = error?.name === 'NotAllowedError'
        ? 'Camera permission was denied. You can continue without webcam.'
        : error?.name === 'NotFoundError'
          ? 'No webcam was found. You can continue without webcam.'
          : 'Camera could not be started. You can continue without webcam.';
      setCameraError(message);
      logProctorEvent('CAMERA_UNAVAILABLE', message);
    }
  }, [logProctorEvent]);
  const disableCamera = useCallback(() => {
    stopFaceDetection();
    faceModelLoadingRef.current = false;
    streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null;
    if (cameraRef.current) cameraRef.current.srcObject = null;
    setCameraEnabled(false); setCameraStatus('optional'); setShowCameraPreview(false); setFaceStatus('optional'); setFaceCount(0); setFaceBoxes([]); setFaceScreening('not-started'); setFaceSaved(false); faceCaptureRef.current = null; setFaceModelStatus('not-loaded'); lastFaceStateRef.current = 'optional';
    logProctorEvent('CAMERA_DISABLED', 'Student turned off optional webcam');
  }, [logProctorEvent, stopFaceDetection]);
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) { await document.documentElement.requestFullscreen(); setFullscreenUsed(true); setFullscreenActive(true); logProctorEvent('FULLSCREEN_ENTER', 'Student entered fullscreen'); }
      else await document.exitFullscreen();
    } catch { logProctorEvent('FULLSCREEN_UNAVAILABLE', 'Fullscreen permission was unavailable'); }
  }, [logProctorEvent]);
  useEffect(() => {
    const onVisibility = () => { if (examStarted && document.visibilityState === 'hidden') logProctorEvent('TAB_SWITCH', 'Quiz tab became hidden or another window was opened'); };
    const onFullscreen = () => { const active = Boolean(document.fullscreenElement); setFullscreenActive(active); if (examStarted && fullscreenUsed && !active && !finishedRef.current) logProctorEvent('FULLSCREEN_EXIT', 'Student exited fullscreen during the quiz'); };
    const onOnline = () => setSystemOnline(navigator.onLine);
    document.addEventListener('visibilitychange', onVisibility); document.addEventListener('fullscreenchange', onFullscreen); window.addEventListener('online', onOnline); window.addEventListener('offline', onOnline);
    return () => { document.removeEventListener('visibilitychange', onVisibility); document.removeEventListener('fullscreenchange', onFullscreen); window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOnline); };
  }, [examStarted, fullscreenUsed, logProctorEvent]);
  // Attach the camera stream immediately after the conditional video element mounts.
  // srcObject MUST be assigned before waiting for loadedmetadata; otherwise the
  // event can never fire and the webcam preview remains black.
  useEffect(() => {
    const video = cameraRef.current;
    const stream = streamRef.current;
    if (!showCameraPreview || !cameraEnabled || !video || !stream) return;

    const attachId = ++videoAttachVersionRef.current;
    let cancelled = false;

    const waitForVideoEvent = (eventName, timeoutMs = 12000) => new Promise((resolve, reject) => {
      if (eventName === 'loadedmetadata' && video.readyState >= 1) return resolve();
      if (eventName === 'loadeddata' && video.readyState >= 2) return resolve();

      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error(`Camera video did not emit ${eventName} in time.`));
      }, timeoutMs);
      const onReady = () => { cleanup(); resolve(); };
      const onError = () => { cleanup(); reject(new Error('The browser could not decode the webcam stream.')); };
      const cleanup = () => {
        window.clearTimeout(timer);
        video.removeEventListener(eventName, onReady);
        video.removeEventListener('error', onError);
      };
      video.addEventListener(eventName, onReady, { once: true });
      video.addEventListener('error', onError, { once: true });
    });

    const attach = async () => {
      try {
        // Attach FIRST. This is what triggers loadedmetadata/loadeddata.
        video.srcObject = stream;
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('autoplay', '');
        video.setAttribute('muted', '');

        await waitForVideoEvent('loadedmetadata');
        if (cancelled || attachId !== videoAttachVersionRef.current) return;

        await video.play();
        if (video.readyState < 2) await waitForVideoEvent('loadeddata');
        if (cancelled || attachId !== videoAttachVersionRef.current) return;

        const hasLiveTrack = stream.getVideoTracks().some(track => track.readyState === 'live' && track.enabled);
        if (!hasLiveTrack) {
          setCameraError('Camera stream ended. Turn the webcam off and enable it again.');
          setCameraStatus('unavailable');
          return;
        }

        setCameraError('');
        if (!faceDetectorRef.current && !faceModelLoadingRef.current) {
          startFaceDetection(video);
        }
      } catch (error) {
        if (cancelled) return;
        console.warn('Webcam preview could not start:', error);
        setCameraError(error?.name === 'NotAllowedError'
          ? 'Browser blocked webcam playback. Check camera permission and reload the exam.'
          : 'Webcam is enabled, but no live video frames arrived. Check the selected camera and try enabling it again.');
        setCameraStatus('unavailable');
      }
    };

    attach();

    const onTrackEnded = () => {
      if (!cancelled) {
        setCameraStatus('unavailable');
        setCameraError('Webcam disconnected. Turn the webcam off and enable it again.');
        stopFaceDetection();
      }
    };
    stream.getVideoTracks().forEach(track => track.addEventListener('ended', onTrackEnded));

    return () => {
      cancelled = true;
      if (video.srcObject === stream) {
        video.pause();
        video.srcObject = null;
      }
      stream.getVideoTracks().forEach(track => track.removeEventListener('ended', onTrackEnded));
    };
  }, [showCameraPreview, cameraEnabled, examStarted, startFaceDetection, stopFaceDetection]);

  useEffect(() => () => { if (faceLoopRef.current) window.clearInterval(faceLoopRef.current); faceDetectorRef.current?.close?.(); streamRef.current?.getTracks().forEach(track => track.stop()); }, []);
  const finish = useCallback((reason = 'manual') => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    logProctorEvent('EXAM_FINISHED', `Exam submitted: ${reason}`);
    stopFaceDetection();
    streamRef.current?.getTracks().forEach(track => track.stop());
    const finalAnswers = answersRef.current;
    const score = questions.reduce((sum, q, i) => sum + (finalAnswers[i] === q.correctAnswer ? 1 : 0), 0);
    const total = questions.length;
    const answeredCount = finalAnswers.filter(value => value !== null).length;
    const wrong = finalAnswers.reduce((count, value, index) => count + (value !== null && value !== questions[index].correctAnswer ? 1 : 0), 0);
    const percentage = total ? Math.round((score / total) * 100) : 0;
    const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
    onFinish({ score, total, wrong, skipped: total - answeredCount, percentage, grade, answered: answeredCount, markedForReview: markedRef.current.filter(Boolean).length, proctoring: { attemptId: attemptIdRef.current, cameraStatus, warnings: proctorWarnings, events: proctorEvents, submissionReason: reason } });
  }, [questions, onFinish, cameraStatus, proctorWarnings, proctorEvents, logProctorEvent, stopFaceDetection]);
  useEffect(() => {
    if (!examStarted) return;
    const timer = setInterval(() => setSeconds(s => { if (s <= 1) { clearInterval(timer); setTimeout(() => finish('time_expired'), 0); return 0; } return s - 1; }), 1000);
    return () => clearInterval(timer);
  }, [examStarted, finish]);
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { markedRef.current = marked; }, [marked]);
  const choose = value => setAnswers(old => { const next = [...old]; next[current] = value; answersRef.current = next; return next; });
  const toggleMark = () => setMarked(old => { const next = [...old]; next[current] = !next[current]; return next; });
  const toggleFlag = () => setFlagged(old => { const next = [...old]; next[current] = !next[current]; return next; });
  const time = `${String(Math.floor(seconds / 3600)).padStart(2,'0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
  const answered = answers.filter(Boolean).length;
  const q = questions[current];
  const cameraFeed = (className) => (
    <div className={`face-scan-frame webcam-photo-only ${className || ''}`}>
      <video ref={cameraRef} autoPlay muted playsInline className="face-scan-video" />
      {cameraError ? <div className="face-scan-error" role="status">{cameraError}</div> : null}
    </div>
  );
  if (!q) return <main className={`exam-screen ${dark ? "exam-dark" : ""}`}><section className="exam-question-card"><h2>No questions are available for this topic.</h2><button className="exam-primary" onClick={onHome}>Back to dashboard</button></section></main>;
  const progress = Math.round(((current + 1) / questions.length) * 100);
  if (!examStarted) return <main className={`exam-screen ${dark ? 'exam-dark' : ''}`}>
    <header className="exam-navbar">
      <button className="exam-brand" onClick={onHome}><span className="qt-logo-mark exam-logo-mark">✦</span><b>QuizTech</b></button>
      <span className="exam-nav-divider"/><div className="exam-title">AI Proctored · Pre-Exam System Check</div>
      <div className="exam-nav-spacer"/><button className="exam-theme-toggle" onClick={() => setDark(!dark)}>{dark ? '☀' : '☾'}</button>
    </header>
    <section className="proctor-precheck-wrap">
      <div className="proctor-precheck-heading"><span className="eyebrow">SECURE EXAMINATION</span><h1>Before you begin</h1><p>Run a quick system check. Webcam is optional; camera frames are processed locally and are not recorded or uploaded.</p></div>
      <div className="proctor-precheck-grid">
        <section className="proctor-check-card">
          <h2>Pre-Exam System Check</h2>
          <div className="proctor-check-row"><span>Browser compatibility</span><b className="check-ok">✓ Supported</b></div>
          <div className="proctor-check-row"><span>Internet connection</span><b className={systemOnline ? 'check-ok' : 'check-bad'}>{systemOnline ? '✓ Connected' : '× Offline'}</b></div>
          <div className="proctor-check-row"><span>Fullscreen capability</span><b className="check-ok">{document.fullscreenEnabled ? '✓ Available' : 'Optional'}</b></div>
          <div className="proctor-check-row"><span>Webcam</span><b className={cameraEnabled ? 'check-ok' : 'check-optional'}>{cameraEnabled ? '✓ Enabled' : 'Optional · Not enabled'}</b></div>
          <div className="proctor-check-row"><span>Face detection</span><b className={faceModelStatus === 'ready' ? 'check-ok' : faceModelStatus === 'unavailable' ? 'check-bad' : 'check-optional'}>{faceModelStatus === 'ready' ? '✓ Ready' : faceModelStatus === 'loading' ? 'Loading model…' : cameraEnabled ? 'Checking' : 'Requires webcam'}</b></div>
          <p className="proctor-privacy-note">You can start without a webcam. Face detection is only active if you choose to enable your camera.</p>
          <div className="proctor-precheck-actions">
            {!cameraEnabled ? <button className="exam-next" onClick={enableCamera}>Enable optional webcam</button> : <button className="exam-previous" onClick={disableCamera}>Turn webcam off</button>}
            <button className="exam-previous" onClick={toggleFullscreen}>{fullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen'}</button>
            <button className="exam-next proctor-start-button" disabled={!systemOnline || (cameraEnabled && (!faceSaved || !faceCaptureRef.current))} onClick={() => { logProctorEvent('EXAM_STARTED', cameraEnabled ? 'One face was captured locally; student started the exam.' : 'Student started exam without optional webcam.'); setExamStarted(true); }}>{!systemOnline ? 'Reconnect to start' : cameraEnabled && (!faceSaved || !faceCaptureRef.current) ? 'Position your face in the box to start' : 'Start Exam →'}</button>
          </div>
        </section>
        <section className="proctor-camera-card">
          <div className="proctor-camera-heading"><h2>Webcam preview</h2><span className={cameraEnabled ? 'live-pill' : 'optional-pill'}>{cameraEnabled ? '● LIVE' : 'OPTIONAL'}</span></div>
          {cameraEnabled ? cameraFeed('precheck-face-feed') : <div className="proctor-camera-placeholder"><span>◉</span><b>Camera is optional</b><small>Enable your webcam to run live face screening before the exam.</small></div>}
          <p className="proctor-privacy-note">Camera frames are processed locally for this exam session and are not uploaded or permanently stored.</p>

        </section>
      </div>
      <div className="proctor-precheck-footer"><span>Quiz: {userData?.topic || userData?.course || 'Practice Exam'}</span><span>{questions.length} questions · 60 minutes</span><span>Camera optional</span></div>
    </section>
  </main>;
  return <main className={`exam-screen ${dark ? "exam-dark" : ""}`}>
    <header className="exam-navbar">
      <button className="exam-brand" onClick={onHome}><span className="qt-logo-mark exam-logo-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 35 12v16L20 37 5 28V12z" fill="none" stroke="currentColor" strokeWidth="2.5"/><path d="m16 17 4 3-4 3m8-6-4 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span><b>QuizTech</b></button>
      <span className="exam-nav-divider" />
      <div className="exam-title"><span className="exam-code-icon">&lt;/&gt;</span><span>Mock Exam – {userData?.course || 'Full Stack Development'}</span></div>
      <div className="exam-nav-spacer" /><button className="exam-theme-toggle" onClick={() => setDark(!dark)} aria-label="Toggle color theme" title={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? "☀" : "☾"}</button>
      <div className={`exam-proctored ${proctorWarnings ? 'has-warnings' : ''}`} title={`${proctorWarnings} proctoring warning(s)`}><span>▣</span> AI Proctored <i /></div>
      <div className="exam-user"><span className="exam-avatar">{(userData?.username || 'S').split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase()}</span><span><b>{userData?.username || 'Student'}</b><small>Student</small></span><span className="exam-chevron">⌄</span></div>
    </header>

    <div className="exam-layout">
      <section className="exam-main-column">
        <div className="exam-progress-panel">
          <div className="exam-progress-label"><span className="exam-document-icon">▤</span><b>Question {current + 1} <small>of {questions.length}</small></b></div>
          <div className="exam-progress-track"><span style={{width:`${progress}%`}} /></div>
          <span className="exam-progress-percent">{progress}% Complete</span>
          <div className="exam-hourglass">
            <span className="hourglass-visual" role="img" aria-label="Hourglass automatically flipping while sand flows">
              <svg className="hourglass-svg" viewBox="0 0 64 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <defs>
                  <linearGradient id="hgFrame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe7ff"/><stop offset=".45" stopColor="#c98aff"/><stop offset="1" stopColor="#8b4bd6"/></linearGradient>
                  <linearGradient id="hgSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2a6"/><stop offset=".55" stopColor="#ffb8df"/><stop offset="1" stopColor="#d85be9"/></linearGradient>
                  <clipPath id="hgGlassClip"><path d="M13 9H51C51 24 44 30 32 40C44 50 51 56 51 71H13C13 56 20 50 32 40C20 30 13 24 13 9Z"/></clipPath>
                </defs>
                <path d="M9 5H55M9 75H55" stroke="url(#hgFrame)" strokeWidth="5" strokeLinecap="round"/>
                <path d="M13 9H51C51 24 44 30 32 40C44 50 51 56 51 71H13C13 56 20 50 32 40C20 30 13 24 13 9Z" fill="#f8eaff" fillOpacity=".16" stroke="url(#hgFrame)" strokeWidth="2.6" strokeLinejoin="round"/>
                <g clipPath="url(#hgGlassClip)">
                  <path className="hourglass-sand-top" d="M16 12H48C47 22 41 27 32 34C23 27 17 22 16 12Z" fill="url(#hgSand)"/>
                  <path className="hourglass-sand-bottom" d="M32 47C39 53 45 59 48 68H16C19 59 25 53 32 47Z" fill="url(#hgSand)"/>
                  <path className="hourglass-sand-stream" d="M32 34V49" stroke="#ffe9a8" strokeWidth="2.6" strokeLinecap="round"/>
                  <circle className="hourglass-sand-drop" cx="32" cy="42" r="2.1" fill="#fff0a6"/>
                </g>
                <path d="M13 9H51M13 71H51" stroke="#fff" strokeOpacity=".62" strokeWidth="1"/>
              </svg>
              <span className="hourglass-glow" />
            </span>
            <div><b>{time}</b><small>Time Remaining</small></div>
          </div>
        </div>

        <section className="exam-question-card">
          <div className="exam-question-meta"><span className="exam-q-number">Q{current + 1}</span><span className="exam-topic-chip">▰ &nbsp;Topic: {userData?.topic || sourceKey}</span><span className="exam-difficulty-chip">▥ &nbsp;Difficulty: <b>Medium</b></span><button className={`exam-flag ${flagged[current]?'active':''}`} onClick={toggleFlag} title={flagged[current]?'Remove flag':'Flag question'} aria-label="Flag question">⚑</button></div>
          <h1>{q.question}</h1>
          <div className="exam-answer-list">{q.options.map((option,i)=><button type="button" key={`${current}-${option}`} className={`exam-answer ${answers[current]===option?'selected':''}`} onClick={()=>choose(option)}><span className="exam-radio">{answers[current]===option?'●':''}</span><b>{String.fromCharCode(65+i)}.</b><span className="exam-option-text">{option}</span>{answers[current]===option&&<strong className="exam-check">✓</strong>}</button>)}</div>
          <div className="exam-question-actions"><button className={`exam-review ${marked[current]?'active':''}`} onClick={toggleMark}><span>♧</span>{marked[current]?'Marked for Review':'Mark for Review'}</button><div className="exam-nav-actions"><button className="exam-previous" disabled={current===0} onClick={()=>setCurrent(c=>c-1)}>← &nbsp; Previous</button>{current===questions.length-1?<button className="exam-next" onClick={()=>setShowSubmit(true)}>Finish & Submit &nbsp; →</button>:<button className="exam-next" onClick={()=>setCurrent(c=>c+1)}>Next &nbsp; →</button>}</div></div>
        </section>
      </section>

      <aside className="exam-sidebar"><section className="exam-palette-card"><h2>▤ &nbsp;Question Palette</h2><div className="exam-palette-grid">{questions.map((_,i)=><button type="button" key={i} aria-label={`Go to question ${i+1}`} className={`${i===current?'current':''} ${answers[i]?'answered':''} ${marked[i]?'review':''} ${flagged[i]?'flagged':''}`} onClick={()=>setCurrent(i)}>{i+1}{flagged[i]&&<i>⚑</i>}</button>)}</div><div className="exam-legend"><span><i className="legend-green"/>Answered ({answered})</span><span><i className="legend-red"/>Not Answered ({questions.length-answered})</span><span><i className="legend-purple"/>Mark for Review ({marked.filter(Boolean).length})</span><span><i className="legend-flag"/>Flagged ({flagged.filter(Boolean).length})</span></div></section><button className="exam-submit" onClick={()=>setShowSubmit(true)}>➤ &nbsp; Submit Quiz</button><div className="exam-sidebar-note"><span>◈</span><p>Your answers are saved automatically as you select an option.</p></div><section className="exam-proctor-card">
        <div className="exam-proctor-heading"><b>◉ &nbsp;AI Proctoring Console</b><span className="exam-proctor-live">LIVE</span></div>
        {showCameraPreview && cameraFeed('exam-face-feed')}
        <div className="exam-proctor-row"><span>Webcam</span><b className={cameraEnabled?'is-ok':'is-muted'}>{cameraEnabled?'On':'Optional'}</b></div>
        <div className="exam-proctor-row"><span>Face detection</span><b className={faceStatus==='detected'?'is-ok':faceStatus==='missing'||faceStatus==='multiple'?'is-warning':'is-muted'}>{faceStatus==='detected'?'1 face':faceStatus==='missing'?'Not detected':faceStatus==='multiple'?`${faceCount} faces`:faceStatus==='unavailable'?'Unavailable':cameraEnabled?'Checking':'Not active'}</b></div>
        <div className="exam-proctor-row"><span>Face screening</span><b className={faceScreening==='passed'?'is-ok':faceScreening==='no-face'||faceScreening==='multiple-faces'?'is-warning':'is-muted'}>{faceScreening==='passed'?'Passed':faceScreening==='no-face'?'No face':faceScreening==='multiple-faces'?'Multiple faces':faceScreening==='unavailable'?'Unavailable':faceScreening==='scanning'?'Scanning':'Not started'}</b></div>
        <div className="exam-proctor-row"><span>Tab activity</span><b className="is-ok">Monitoring</b></div>
        <div className="exam-proctor-row"><span>Fullscreen</span><b className={fullscreenActive?'is-ok':'is-muted'}>{fullscreenActive?'Active':'Off'}</b></div>
        <div className="exam-proctor-row"><span>Warnings</span><b className={proctorWarnings?'is-warning':'is-ok'}>{proctorWarnings}</b></div>
        <div className="exam-proctor-actions"><button type="button" onClick={cameraEnabled?disableCamera:enableCamera}>{cameraEnabled?'Turn camera off':'Enable webcam (optional)'}</button><button type="button" onClick={toggleFullscreen}>{fullscreenActive?'Exit fullscreen':'Enter fullscreen'}</button></div>
        {cameraError&&<p className="exam-proctor-error">{cameraError}</p>}
        <div className="proctor-activity-feed"><b>Recent activity</b>{proctorEvents.slice(-5).reverse().map((event,i)=><div key={event.id || `${event.eventType}-${i}`}><span className={['FACE_NOT_DETECTED','MULTIPLE_FACES','TAB_SWITCH','FULLSCREEN_EXIT'].includes(event.eventType)?'activity-alert':'activity-ok'}>●</span><span>{event.detail || event.eventType.replaceAll('_',' ')}</span><small>{new Date(event.occurredAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></div>)}{!proctorEvents.length&&<small>No events recorded yet.</small>}</div>
        <p className="exam-proctor-footnote">Optional webcam. Face boxes are detected locally; camera video is never uploaded. Only event status is sent to the server.</p>
      </section></aside>
    </div>

    {proctorWarnings > 0 && <div className="exam-proctor-toast" role="status">Proctoring notice: {proctorWarnings} event(s) recorded. Please stay on the quiz tab.</div>}
    {showSubmit && <div className="exam-modal-backdrop" role="presentation"><section className="exam-submit-modal" role="dialog" aria-modal="true" aria-labelledby="exam-submit-title"><div className="exam-modal-icon">?</div><h2 id="exam-submit-title">Submit your quiz?</h2><p>You have answered <b>{answered}</b> out of <b>{questions.length}</b> questions. <b>{questions.length-answered}</b> remain unanswered.</p>{marked.some(Boolean)&&<p>{marked.filter(Boolean).length} question(s) are marked for review.</p>}<div><button className="exam-previous" onClick={()=>setShowSubmit(false)}>Continue Quiz</button><button className="exam-next" onClick={() => finish('manual')}>Submit Now</button></div></section></div>}
  </main>;
}
