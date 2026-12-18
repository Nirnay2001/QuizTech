import { useState } from 'react';
import Home from '../components/Home.jsx';
import Auth from '../components/Auth.jsx';
import Quiz from '../components/Quiz.jsx';
import Result from '../components/Result.jsx';
import Certificate from '../components/Certificate.jsx';
import Dashboard from '../components/Dashboard.jsx';
import AIStudio from '../components/AIStudio.jsx';

export default function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('quiztech-user') || 'null'); } catch { return null; } });
  const [quizData, setQuizData] = useState(null);
  const [result, setResult] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem('quiztech-theme') === 'dark');
  const changeTheme = (value) => { setDark(value); localStorage.setItem('quiztech-theme', value ? 'dark' : 'light'); };

  const startQuiz = (data) => { setQuizData(data); setResult(null); setPage('quiz'); };
  const finishQuiz = async (res) => {
    const record = { ...res, name: quizData?.username || user?.name || 'Student', studentId: quizData?.studentId, email: quizData?.email, department: quizData?.department, course: quizData?.course, topic: quizData?.topic, subject: quizData?.topic, createdAt: new Date().toISOString() };
    try { const key = `quiztech-results-${quizData?.email || user?.email}`; const previous = JSON.parse(localStorage.getItem(key) || '[]'); record.attemptNumber = previous.length + 1; localStorage.setItem(key, JSON.stringify([...previous, record])); } catch {}
    try { await fetch('/api/results', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) }); } catch (error) { console.warn('Result API unavailable; showing result locally.', error); }
    setResult(record);
    setPage('result');
  };
  const logout = () => { localStorage.removeItem('quiztech-user'); setUser(null); setPage('home'); };

  return <div className={dark ? 'app dark' : 'app'}>
    {page === 'home' && <Home onAuth={() => setPage('auth')} onDashboard={() => setPage('dashboard')} dark={dark} setDark={changeTheme} user={user} />}
    {page === 'auth' && <Auth onBack={() => setPage('home')} onSuccess={(u) => { setUser(u); localStorage.setItem('quiztech-user', JSON.stringify(u)); setPage('dashboard'); }} dark={dark} setDark={changeTheme} />}
    {page === 'dashboard' && <Dashboard dark={dark} setDark={changeTheme} user={user} onContinueLearning={() => setPage('ai-studio')} onStart={startQuiz} onLogout={logout} onHome={() => setPage('home')} onCertificate={(record) => { setResult(record); setQuizData({ username: record.name, studentId: record.studentId, department: record.department, course: record.course, topic: record.topic }); setPage('certificate'); }} />}
    {page === 'ai-studio' && <AIStudio user={user} dark={dark} setDark={changeTheme} onBack={() => setPage('dashboard')} />}
    {page === 'quiz' && <Quiz dark={dark} setDark={changeTheme} userData={quizData} onFinish={finishQuiz} onHome={() => setPage('dashboard')} />}
    {page === 'result' && <Result result={result} onCertificate={() => setPage('certificate')} onRestart={() => setPage('dashboard')} onHome={() => setPage('dashboard')} />}
    {page === 'certificate' && <Certificate userData={{ username: quizData?.username || user?.name || 'Student', studentId: quizData?.studentId, topic: quizData?.topic, department: quizData?.department }} result={result} onBack={() => setPage(user && quizData?.studentId ? 'dashboard' : 'result')} />}
  </div>;
}
