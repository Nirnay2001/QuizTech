import { useEffect, useMemo, useState } from 'react';
import { questionBank } from '../data/questions.js';
import '../data/expandQuestionBank.js';

const paths = {
  Engineering: { courses: ['Computer Science Engineering','Electrical Engineering','Mechanical Engineering','Civil Engineering'], subjects: ['Programming Fundamentals','Digital Electronics','Engineering Mechanics','Thermodynamics','Structural Engineering','Surveying'] },
  Biology: { courses: ['Medical Science','Nursing','Biotechnology','Physiotherapy'], subjects: ['Biology','Anatomy','Physiology','Nursing Fundamentals','Patient Care'] },
  Law: { courses: ['LLB','BA LLB','Criminal Justice'], subjects: ['Constitutional Law','Criminal Law','General Knowledge'] },
  Agriculture: { courses: ['BSc Agriculture','Horticulture','Agronomy'], subjects: ['Agronomy','Horticulture','Soil Science'] },
  Computer: { courses: ['BCA','BSc Computer Science','MCA'], subjects: ['Java','Python','DBMS','HTML'] }
};
const bankFor = (subject) => questionBank[subject] || questionBank[({
  'Computer Science Engineering':'Java','BCA':'Java','BSc Computer Science':'Python','MCA':'DBMS',
  'Medical Science':'Biology','Nursing':'Biology','Biotechnology':'Biology','Physiotherapy':'Biology',
  'LLB':'Law','BA LLB':'Law','Criminal Justice':'Law','BSc Agriculture':'Agriculture','Horticulture':'Agriculture',
  'Agronomy':'Agriculture','Electrical Engineering':'Engineering','Mechanical Engineering':'Engineering','Civil Engineering':'Engineering'
})[subject]] || questionBank.Java;

const initials = (name='Student') => name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const dateKey = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };

export default function Dashboard({ user, onStart, onLogout, onHome, onCertificate, onContinueLearning = () => {}, dark = false, setDark = () => {} }) {
  const [department, setDepartment] = useState('');
  const [course, setCourse] = useState('');
  const [topic, setTopic] = useState('');
  const [questionCount, setQuestionCount] = useState('40');
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState('practice');
  const [showProfile, setShowProfile] = useState(false);
  const [proctorReports, setProctorReports] = useState([]);
  const [proctorReportError, setProctorReportError] = useState('');
  const [proctorReportsLoading, setProctorReportsLoading] = useState(false);
  useEffect(() => {
    if (user?.role !== 'teacher' || activeTab !== 'proctoring') return;
    let cancelled = false;
    const loadReports = async () => {
      setProctorReportsLoading(true); setProctorReportError('');
      try {
        const token = localStorage.getItem('quiztech-token');
        const response = await fetch('/api/proctoring/reports', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load proctoring reports.');
        if (!cancelled) setProctorReports(data.events || []);
      } catch (error) { if (!cancelled) setProctorReportError(error.message); }
      finally { if (!cancelled) setProctorReportsLoading(false); }
    };
    loadReports();
    return () => { cancelled = true; };
  }, [user?.role, activeTab]);
  const name = user?.name || user?.username || 'Student';
  const history = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(`quiztech-results-${user?.email}`) || '[]').slice().reverse(); } catch { return []; }
  }, [user?.email]);
  const allResults = useMemo(() => {
    try { return Object.keys(localStorage).filter(k => k.startsWith('quiztech-results-')).flatMap(k => JSON.parse(localStorage.getItem(k) || '[]')); } catch { return []; }
  }, [history.length]);
  const leaders = [...allResults].sort((a,b) => (b.percentage||0)-(a.percentage||0)).slice(0,5);
  const average = history.length ? Math.round(history.reduce((s,r)=>s+(r.percentage||0),0)/history.length) : 0;
  const passed = history.filter(r => (r.percentage||0) >= 50).length;
  const availableCourses = department ? paths[department].courses : [];
  const availableTopics = department && course ? paths[department].subjects : [];
  const days = [...new Set(history.map(r=>dateKey(r.createdAt)).filter(Boolean))].sort().reverse();
  const streak = (() => {
    if (!days.length) return 0;
    let count=0, cursor=new Date(); cursor.setHours(0,0,0,0);
    const today=dateKey(cursor), yesterdayDate=new Date(cursor); yesterdayDate.setDate(yesterdayDate.getDate()-1);
    if (days[0]!==today && days[0]!==dateKey(yesterdayDate)) return 0;
    for (let i=0;i<days.length;i++) {
      const expected=new Date(cursor); expected.setDate(expected.getDate()-i);
      if (days.includes(dateKey(expected))) count++; else break;
    }
    return count;
  })();
  const begin = () => {
    if (!department || !course || !topic) { setNotice('Please select your department, course and subject/topic first.'); return; }
    const actualBank = bankFor(topic);
    const distinct = [...new Set((actualBank || []).map(q=>String(q.question||'').trim().toLowerCase()))].filter(Boolean);
    if (distinct.length < Number(questionCount)) { setNotice(`This topic currently has ${distinct.length} distinct questions. Please choose another topic.`); return; }
    setNotice('');
    onStart({ username:name, email:user?.email, studentId:user?.id, department, course, topic, questionCount:Number(questionCount) });
  };
  const nav = [
    {id:'practice',icon:'✦',label:'Overview'},
    {id:'history',icon:'▤',label:'My Results'},
    {id:'leaderboard',icon:'♛',label:'Leaderboard'},
    ...(user?.role === 'teacher' ? [{id:'proctoring',icon:'◉',label:'Proctoring Reports'}] : [])
  ];
  const tabTitle = activeTab==='practice' ? 'Your learning space' : activeTab==='history' ? 'Your quiz history' : activeTab==='proctoring' ? 'Proctoring reports' : 'Campus champions';
  return <main className={`dashboard-page dashboard-shell ${dark ? "portal-dark" : ""}`}>
    <aside className="dash-sidebar">
      <button className="dash-brand" onClick={onHome}><span className="qt-logo-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 35 12v16L20 37 5 28V12z" fill="none" stroke="currentColor" strokeWidth="2.5"/><path d="M14 14h12v12H14z" fill="currentColor" opacity=".22"/><path d="m16 17 4 3-4 3m8-6-4 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>Quiz<span>Tech</span></span></button>
      <div className="dash-side-label">LEARNING MENU</div>
      <nav className="dash-side-nav" aria-label="Dashboard navigation">
        {nav.map(item=><button key={item.id} className={activeTab===item.id?'active':''} onClick={()=>setActiveTab(item.id)}><span>{item.icon}</span>{item.label}{item.id==='history'&&history.length>0&&<i>{history.length}</i>}</button>)}
      </nav>
      <div className="dash-sidebar-bottom">
        <div className="dash-side-tip"><span>✧</span><b>Keep growing!</b><p>Small practice sessions build lasting confidence.</p></div>
        <button className="dash-side-link" onClick={onHome}>⌂ <span>Back to website</span></button>
        <button className="dash-side-link logout" onClick={onLogout}>↪ <span>Log out</span></button>
      </div>
    </aside>

    <section className="dash-main">
      <header className="dash-topbar">
        <div><span className="dash-breadcrumb">STUDENT PORTAL</span><span className="dash-top-title"> / {tabTitle}</span></div>
        <div className="dash-top-actions"><button className="portal-theme-toggle" onClick={() => setDark(!dark)} aria-label="Toggle color theme" title={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? "☀ Light" : "☾ Dark"}</button>
          <span className="dash-online"><i/> Learning mode</span>
          <div className="dash-profile-wrap">
            <button className="dash-profile" onClick={()=>setShowProfile(v=>!v)}><span>{initials(name)}</span><b>{name}</b><small>⌄</small></button>
            {showProfile&&<div className="dash-profile-pop"><b>{name}</b><small>{user?.email || 'Student account'}</small><button onClick={onLogout}>Log out</button></div>}
          </div>
        </div>
      </header>

      <div className="dashboard-content dash-content">
        <section className="dash-hero">
          <div className="dash-hero-copy">
            <span className="eyebrow">✦ STUDENT LEARNING PORTAL</span>
            <h1>Welcome back, {name.split(' ')[0]}!</h1>
            <p>Every question you practice brings you one step closer to your goals.</p>
            <div className="dash-hero-actions"><button className="primary" onClick={onContinueLearning}>Continue learning <span>→</span></button><span>🎓 &nbsp; Learn · Practice · Achieve</span></div>
          </div>
          <div className="dash-hero-art" aria-hidden="true"><div className="dash-art-orbit orbit-one"/><div className="dash-art-orbit orbit-two"/><div className="dash-art-book">📚</div><span className="dash-art-star star-one">✦</span><span className="dash-art-star star-two">✧</span><span className="dash-art-cap">🎓</span><span className="dash-art-spark">✧</span></div>
          <div className="dash-hero-glow"/>
        </section>

        <section className="dash-stat-grid" aria-label="Learning statistics">
          <article className="dash-stat-card"><span className="dash-stat-icon pink">▤</span><div><small>QUIZ ATTEMPTS</small><b>{history.length}</b><span>Keep your momentum</span></div><i>↗</i></article>
          <article className="dash-stat-card"><span className="dash-stat-icon violet">◉</span><div><small>AVERAGE SCORE</small><b>{history.length?`${average}%`:'—'}</b><span>{history.length?'Across your attempts':'Your progress starts here'}</span></div><i>↗</i></article>
          <article className="dash-stat-card"><span className="dash-stat-icon green">✓</span><div><small>QUIZZES PASSED</small><b>{passed}</b><span>50% score or higher</span></div><i>↗</i></article>
          <article className="dash-stat-card"><span className="dash-stat-icon gold">♨</span><div><small>LEARNING STREAK</small><b>{streak} <em>days</em></b><span>{streak?'You are on a roll!':'Start a daily streak'}</span></div><i>✦</i></article>
        </section>

        {activeTab==='practice' && <>
          <section className="dash-section-heading"><div><span className="eyebrow">YOUR NEXT STEP</span><h2>Build your learning path</h2><p>Choose a department, course and subject to begin your practice.</p></div><span className="dash-section-chip">✧ Personalized practice</span></section>
          <section className="portal-panel dash-learning-panel">
            <div className="dash-learning-heading"><div className="dash-learning-icon">✦</div><div><b>Build your learning path</b><small>Department <span>→</span> Course <span>→</span> Subject</small></div><span className="dash-learning-tag">40 questions available</span></div>
            <div className="portal-form">
              <div className="path-selects">
                <label>Department<select value={department} onChange={e=>{setDepartment(e.target.value);setCourse('');setTopic('');}}><option value="">Select department</option>{Object.keys(paths).map(p=><option key={p}>{p}</option>)}</select></label>
                <label>Course<select value={course} disabled={!department} onChange={e=>{setCourse(e.target.value);setTopic('');}}><option value="">Select course</option>{availableCourses.map(c=><option key={c}>{c}</option>)}</select></label>
                <label>Subject / Topic<select value={topic} disabled={!course} onChange={e=>setTopic(e.target.value)}><option value="">Select subject</option>{availableTopics.map(t=><option key={t}>{t}</option>)}</select></label>
              </div>
              <div className="quiz-launch-row"><label>Questions<select value={questionCount} onChange={e=>setQuestionCount(e.target.value)}><option value="10">10 questions</option><option value="20">20 questions</option><option value="30">30 questions</option><option value="40">40 questions</option></select></label><span className="timer-note">◷ 1 hour · Auto-submit when time runs out</span><button className="primary launch-quiz" onClick={begin}>Start quiz <span>→</span></button></div>
              {notice&&<p className="notice dash-notice">{notice}</p>}
            </div>
          </section>

          <div className="dash-lower-grid">
            <section className="portal-panel dash-progress-panel"><div className="portal-heading"><span className="eyebrow">KEEP YOUR MOMENTUM</span><h2>Your learning progress</h2><p>A snapshot of your practice journey.</p></div><div className="dash-progress-row"><div className="dash-progress-ring" style={{'--progress':`${average}%`}}><b>{history.length?`${average}%`:'0%'}</b></div><div className="dash-progress-copy"><b>{history.length?'You are making progress!':'Your journey starts today'}</b><p>{history.length?`${passed} of ${history.length} attempts passed. Keep practicing to improve your average.`:'Complete your first quiz to unlock your personal progress insights.'}</p><button className="text-action" onClick={()=>setActiveTab('history')}>View all results ↗</button></div></div>
              <div className="dash-achievements"><div><span>🏅</span><b>First steps</b><small>{history.length?'Unlocked':'Complete a quiz'}</small></div><div><span>🔥</span><b>Consistency</b><small>{streak>=3?'Unlocked':'3-day streak'}</small></div><div><span>🌟</span><b>High scorer</b><small>{history.some(r=>r.percentage>=80)?'Unlocked':'Score 80%+'}</small></div></div>
            </section>
            <section className="portal-panel dash-recent-panel"><div className="portal-heading dash-panel-title"><div><span className="eyebrow">KEEP YOUR MOMENTUM</span><h2>Recent quiz attempts</h2><p>Your latest learning milestones.</p></div><button className="text-action" onClick={()=>setActiveTab('history')}>View all ↗</button></div>
              {history.length?<div className="result-history">{history.slice(0,4).map((r,i)=><article key={i}><div><b>{r.topic||r.subject||'Practice quiz'}</b><small>{r.course||'Course'} · {new Date(r.createdAt).toLocaleDateString('en-IN')}</small></div><strong>{r.percentage}%</strong><span className="history-grade">Grade {r.grade}</span><button className="text-action" onClick={()=>onCertificate(r)}>Certificate ↗</button></article>)}</div>:<div className="dash-empty"><span>✧</span><b>Your first achievement is waiting</b><p>Complete a quiz and your recent attempts will appear here.</p></div>}
            </section>
          </div>
          <section className="portal-panel dash-leader-strip"><div className="portal-heading"><span className="eyebrow">TOP PERFORMERS</span><h2>Global leaderboard</h2><p>Celebrate learning milestones with fellow students.</p></div>{leaders.length?<div className="leader-list">{leaders.map((r,i)=><article key={`${r.email}-${i}`}><span className="leader-rank">{['🥇','🥈','🥉','🏅','🏅'][i]}</span><b>{r.name||'Student'}</b><small>{r.topic||'Quiz'}</small><strong>{r.percentage}%</strong></article>)}</div>:<p className="empty-state">Leaderboard will appear as students complete quizzes.</p>}</section>
        </>}

        {activeTab==='history'&&<section className="portal-panel dash-tab-panel"><div className="portal-heading"><span className="eyebrow">YOUR PROGRESS</span><h2>My quiz results</h2><p>Review your previous attempts and download certificates.</p></div>{history.length?<div className="result-history">{history.map((r,i)=><article key={i}><div><b>{r.topic||r.subject}</b><small>{r.course} · {new Date(r.createdAt).toLocaleString('en-IN')}</small></div><strong>{r.score}/{r.total} · {r.percentage}%</strong><span className="history-grade">Grade {r.grade}</span><button className="text-action" onClick={()=>onCertificate(r)}>View certificate</button></article>)}</div>:<p className="empty-state">Your completed quizzes will be listed here.</p>}</section>}
        {activeTab==='leaderboard'&&<section className="portal-panel dash-tab-panel"><div className="portal-heading"><span className="eyebrow">CAMPUS CHAMPIONS</span><h2>Global leaderboard</h2><p>Top scores from students on this browser.</p></div>{leaders.length?<div className="leader-list">{leaders.map((r,i)=><article key={i}><span className="leader-rank">{['🥇','🥈','🥉','🏅','🏅'][i]}</span><b>{r.name||'Student'}</b><small>{r.topic||'Quiz'}</small><strong>{r.percentage}%</strong></article>)}</div>:<p className="empty-state">No scores yet. Be the first to complete a quiz!</p>}</section>}
        {activeTab==='proctoring' && user?.role==='teacher' && <section className="portal-panel dash-tab-panel teacher-proctor-reports">
          <div className="portal-heading"><span className="eyebrow">EXAM INTEGRITY</span><h2>AI Proctoring Reports</h2><p>Review student monitoring events recorded during mock exams. Events are indicators for review, not proof of misconduct.</p></div>
          <div className="teacher-proctor-summary"><div><b>{proctorReports.length}</b><span>Total recorded events</span></div><div><b>{new Set(proctorReports.map(e=>e.attemptId)).size}</b><span>Exam attempts</span></div><div><b>{proctorReports.filter(e=>['TAB_SWITCH','FULLSCREEN_EXIT','FACE_NOT_DETECTED','MULTIPLE_FACES'].includes(e.eventType)).length}</b><span>Attention events</span></div></div>
          {proctorReportsLoading ? <p className="empty-state">Loading proctoring reports…</p> : proctorReportError ? <p className="notice dash-notice">{proctorReportError}</p> : proctorReports.length ? <div className="teacher-proctor-table-wrap"><table className="teacher-proctor-table"><thead><tr><th>Student</th><th>Event</th><th>Details</th><th>Attempt ID</th><th>Time</th></tr></thead><tbody>{proctorReports.slice().reverse().map(event=><tr key={event.id}><td><b>{event.studentName}</b><small>{event.studentEmail}</small></td><td><span className={['TAB_SWITCH','FULLSCREEN_EXIT','FACE_NOT_DETECTED','MULTIPLE_FACES'].includes(event.eventType)?'report-warning':'report-normal'}>{event.eventType.replaceAll('_',' ')}</span></td><td>{event.detail}</td><td><code>{event.attemptId.slice(0,14)}</code></td><td>{new Date(event.occurredAt).toLocaleString('en-IN')}</td></tr>)}</tbody></table></div> : <p className="empty-state">No proctoring events recorded yet. Events from student mock exams will appear here.</p>}
          <button className="text-action" onClick={()=>setActiveTab('practice')}>← Back to dashboard</button>
        </section>}
        <footer className="dash-footer"><span>© 2026 QuizTech · Learn. Practice. Achieve.</span><button onClick={onHome}>Visit website ↗</button></footer>
      </div>
    </section>
  </main>;
}
