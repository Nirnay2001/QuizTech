
import { useState } from 'react';

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://quiztech-k4ak.onrender.com'
).replace(/\/+$/, '');

export default function Auth({ onBack, onSuccess, dark, setDark }) {
  const [mode, setMode] = useState('signup');
  const [lampOn, setLampOn] = useState(false);
  const [role, setRole] = useState('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    setBusy(true);

    try {
      const endpoint =
        mode === 'signup' ? 'register' : 'login';

      const payload = {
        email: email.trim().toLowerCase(),
        password,
        ...(mode === 'signup' ? {
          name: name.trim(),
          role
        } : {})
      };

      const response = await fetch(
        `${API_URL}/api/auth/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      const contentType = response.headers.get('content-type') || '';

      if (!contentType.includes('application/json')) {
        const responseText = await response.text();

        throw new Error(
          `Server returned a non-JSON response (${response.status}). Check the Render API route.`
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Authentication failed.'
        );
      }

      if (!data.token || !data.user) {
        throw new Error(
          'Server response is missing token or user information. Check the backend authentication route.'
        );
      }

      localStorage.setItem('quiztech-token', data.token);
      onSuccess(data.user);

    } catch (err) {
      console.error('Authentication error:', err);

      setError(
        err.message ||
        'Cannot connect to the QuizTech server.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={`auth-page ${dark ? 'auth-dark' : 'auth-light'}`}>
      <button className="back-home" onClick={onBack}>
        ← QuizTech
      </button>

      <button
        className="auth-theme"
        onClick={() => setDark(!dark)}
        aria-label="Toggle color mode"
      >
        {dark ? '☀ Switch to light' : '☾ Switch to dark'}
      </button>

      <div className="auth-heading">
        <span className="eyebrow">YOUR LEARNING JOURNEY</span>
        <h1>Welcome to <span>QuizTech.</span></h1>
        <p>Learn. Connect. Grow. Make every learning moment count.</p>
      </div>

      <div className="auth-layout">
        <div className={`lamp-stage ${lampOn ? 'lamp-active' : ''}`}>
          <div className="lamp-glow" />
          <div className="lamp-beam" />

          <div className="auth-lamp">
            <svg viewBox="0 0 260 300" role="img"
              aria-label="Animated desk lamp">
              <ellipse cx="132" cy="274" rx="77" ry="15"
                className="lamp-shadow" />
              <path d="M78 266h108c-4-15-15-23-34-25h-40c-19 2-30 10-34 25z"
                className="lamp-foot" />
              <path d="M130 242l-9-97" className="lamp-arm" />
              <circle cx="121" cy="145" r="12" className="lamp-joint" />
              <path d="M122 142l46-52" className="lamp-arm upper" />
              <circle cx="169" cy="89" r="10" className="lamp-joint" />
              <path d="M136 44h70l25 54h-121z" className="lamp-shade" />
              <path d="M146 53h50l15 33h-80z" className="lamp-shade-inner" />
              <path d="M146 100h49l-17 34h-15z" className="lamp-bulb" />
              <path d="M128 242h8" className="lamp-arm" />
            </svg>

            <button
              className="lamp-pull"
              onClick={() => setLampOn(!lampOn)}
              aria-label={lampOn ? 'Switch lamp off' : 'Switch lamp on'}
            >
              <span />
            </button>
          </div>

          <button
            className="lamp-caption"
            onClick={() => setLampOn(!lampOn)}
          >
            {lampOn
              ? '✦ LAMP ON — YOUR JOURNEY BEGINS'
              : '✦ PULL THE LAMP CORD TO ENTER QUIZTECH'}
          </button>
        </div>

        <section className={`auth-card ${lampOn ? 'auth-visible' : ''}`}>
          <span className="eyebrow">START YOUR JOURNEY</span>

          <h2>
            {mode === 'signup'
              ? 'Create your account'
              : 'Welcome back'}
          </h2>

          <p>Join the QuizTech learning community today.</p>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Login
            </button>

            <button
              type="button"
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => {
                setMode('signup');
                setError('');
              }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={submit}>
            {mode === 'signup' && (
              <>
                <label>
                  Full Name
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </label>

                <label>
                  Your Role
                  <div className="role-options">
                    <button
                      type="button"
                      className={role === 'student' ? 'selected' : ''}
                      onClick={() => setRole('student')}
                    >
                      🎓 Student
                    </button>

                    <button
                      type="button"
                      className={role === 'teacher' ? 'selected' : ''}
                      onClick={() => setRole('teacher')}
                    >
                      👩‍🏫 Host / Teacher
                    </button>
                  </div>
                </label>
              </>
            )}

            <label>
              Email Address
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
              />
            </label>

            {mode === 'signup' && (
              <label>
                Confirm Password
                <input
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Confirm your password"
                  required
                />
              </label>
            )}

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="primary auth-submit"
              disabled={busy}
            >
              {busy
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Create Account →'
                  : 'Login →'}
            </button>
          </form>

          <div className="auth-switch">
            {mode === 'signup'
              ? 'Already have an account?'
              : 'New to QuizTech?'}

            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signup' ? 'login' : 'signup');
                setError('');
              }}
            >
              {mode === 'signup' ? 'Login' : 'Create account'}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
