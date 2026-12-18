import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import '../src/AIStudio.css';

const API = '/api/learning';
const starter = { role: 'assistant', content: 'Hi! I’m your QuizTech AI Tutor. Ask me anything to start a general conversation, or upload a PDF/DOCX or enter a subject/topic for focused learning. I can explain concepts, create notes, summarize chapters, make flashcards, and prepare practice questions.' };

function normalizeMarkdown(value = '') {
  return String(value)
    // The model sometimes escapes Markdown punctuation; unescape formatting markers
    // while preserving meaningful LaTeX commands such as \\rightarrow.
    .replace(/\\([*_`#>|~-])/g, '$1')
    .replace(/\\(\*{1,3}|_{1,3}|#{1,6}|-{3,})/g, '$1')
    .replace(/\r\n?/g, '\n')
    .trim();
}

function AssistantContent({ content }) {
  const markdown = normalizeMarkdown(content);
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
        table: ({ node, ...props }) => <div className="ai-markdown-table-wrap"><table {...props} /></div>,
        pre: ({ node, ...props }) => <pre className="ai-markdown-code" {...props} />,
        code: ({ node, inline, ...props }) => <code className={inline ? 'ai-markdown-inline-code' : undefined} {...props} />
      }}
    >
      {markdown}
    </ReactMarkdown>
  );
}
const quickPrompts = [
  { icon: '✦', title: 'Explain a topic', prompt: 'Explain this topic step by step in simple language with examples.' },
  { icon: '▤', title: 'Create study notes', prompt: 'Create detailed, well-structured study notes with headings, definitions and examples.' },
  { icon: '◈', title: 'Summarize material', prompt: 'Summarize the learning material chapter by chapter and highlight the most important points.' },
  { icon: '✓', title: 'Practice questions', prompt: 'Create 10 exam-style multiple-choice questions from this material, with answers and explanations at the end.' }
];

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read this file.'));
    reader.readAsDataURL(file);
  });
}

export default function AIStudio({ user, dark, setDark, onBack }) {
  const [language, setLanguage] = useState('English');
  const [mode, setMode] = useState('chat');
  const [messages, setMessages] = useState([starter]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [document, setDocument] = useState(null);
  const [topic, setTopic] = useState('');
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState(() => `learn-${Date.now()}`);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fileRef = useRef(null);
  const endRef = useRef(null);
  const token = localStorage.getItem('quiztech-token');
  const headers = useMemo(() => token ? { Authorization: `Bearer ${token}` } : {}, [token]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);
  useEffect(() => {
    let active = true;
    fetch(`${API}/history`, { headers }).then(r => r.ok ? r.json() : null).then(data => { if (active && data?.sessions) setSessions(data.sessions); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const saveSession = async (nextMessages, title) => {
    try {
      const response = await fetch(`${API}/history`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ sessionId, title: title || topic || document?.name || 'AI Learning Session', language, messages: nextMessages.slice(-40), documentName: document?.name || '' }) });
      if (response.ok) { const data = await response.json(); setSessions(data.sessions || []); }
    } catch { /* chat remains usable if history storage is unavailable */ }
  };

  const upload = async (file) => {
    if (!file) return;
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown'];
    if (!allowed.includes(file.type) && !/\.(pdf|docx|txt|md)$/i.test(file.name)) { setNotice('Please upload a PDF, DOCX, TXT or Markdown file.'); return; }
    if (file.size > 12 * 1024 * 1024) { setNotice('File size must be 12 MB or less.'); return; }
    setBusy(true); setNotice('Reading your document…');
    try {
      const base64 = await readFileAsBase64(file);
      const response = await fetch(`${API}/upload`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ name: file.name, mimeType: file.type || 'application/octet-stream', data: base64 }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Document upload failed.');
      setDocument({ id: data.documentId, name: data.name, type: data.type });
      setNotice('Document added. Ask anything about its content.');
      setMessages(prev => [...prev, { role: 'assistant', content: `I’ve received **${file.name}**. You can ask me to explain any section, summarize it, create notes, flashcards or practice questions. I’ll keep answers grounded in the uploaded material.` }]);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const send = async (override) => {
    const prompt = String(override ?? input).trim();
    if (!prompt || busy) return;
    const userMessage = { role: 'user', content: prompt };
    const next = [...messages, userMessage];
    setMessages(next); setInput(''); setBusy(true); setNotice('');
    try {
      const response = await fetch(`${API}/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ documentId: document?.id || '', topic, language, messages: next.slice(-12), mode }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'AI Tutor could not respond.');
      const completed = [...next, { role: 'assistant', content: data.answer }];
      setMessages(completed);
      await saveSession(completed, topic || document?.name);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };

  const openSession = (session) => {
    setSessionId(session.sessionId); setMessages(session.messages || [starter]); setTopic(session.title || ''); setDocument(null); setNotice('Previous conversation loaded. Re-upload its source document if you want to ask document-specific follow-up questions.'); setMode('chat');
  };
  const newSession = () => { setSessionId(`learn-${Date.now()}`); setMessages([starter]); setDocument(null); setTopic(''); setInput(''); setNotice(''); setMode('chat'); };

  return <main className={`ai-studio-page ${dark ? 'ai-studio-dark' : ''}`}>
    <header className="ai-studio-topbar">
      <button className="ai-back" onClick={onBack}>← <span>Student Portal</span></button>
      <div className="ai-studio-brand"><span>✦</span><b>QuizTech</b><i>/</i><strong>AI Learning Studio</strong></div>
      <div className="ai-top-actions"><span className="ai-online"><i/> AI Tutor</span><button className="ai-theme" onClick={() => setDark(!dark)}>{dark ? '☀ Light' : '☾ Dark'}</button><span className="ai-user-avatar">{(user?.name || 'S').slice(0,1).toUpperCase()}</span></div>
    </header>
    <div className="ai-studio-layout">
      <aside className={`ai-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <button className="ai-new-chat" onClick={newSession}>＋ New learning session</button>
        <div className="ai-sidebar-label">LEARNING TOOLS</div>
        {[['chat','◉','AI Tutor Chat'],['notes','▤','Study Notes'],['flashcards','▧','Flashcards'],['quiz','✓','Practice Questions']].map(([id,icon,label]) => <button key={id} className={`ai-tool-link ${mode===id?'active':''}`} onClick={() => { setMode(id); setSidebarOpen(false); if (id!=='chat') setInput(({notes:'Create detailed study notes from my source.',flashcards:'Create 15 flashcards from my source.',quiz:'Create 10 MCQs from my source with answers and explanations.'})[id]); }}><span>{icon}</span>{label}</button>)}
        <div className="ai-sidebar-label ai-history-label">RECENT SESSIONS</div>
        <div className="ai-session-list">{sessions.map(item => <button key={item.sessionId} onClick={() => openSession(item)}>◷ <span>{item.title || 'Learning session'}</span></button>)}{!sessions.length && <p>Your saved learning sessions will appear here.</p>}</div>
        <div className="ai-sidebar-bottom"><span>✧</span><b>Learn at your pace</b><p>Chat freely, or upload a source for document-based answers.</p></div>
      </aside>
      <section className="ai-workspace">
        <div className="ai-workspace-heading"><div><span className="ai-eyebrow">YOUR PERSONAL STUDY COMPANION</span><h1>What would you like to learn?</h1><p>Ask a question, upload your study material, or explore a new topic.</p></div><button className="ai-mobile-menu" onClick={() => setSidebarOpen(v=>!v)}>☰ Tools</button></div>
        <div className="ai-source-row">
          <div className="ai-source-card"><span className="ai-source-icon">⇧</span><div><b>{document ? document.name : 'Upload study material'}</b><small>{document ? `${document.type.toUpperCase()} · Ready to ask` : 'PDF, DOCX, TXT or MD · Up to 12 MB'}</small></div><button onClick={() => fileRef.current?.click()}>{document ? 'Change' : 'Upload'}</button><input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" hidden onChange={e => upload(e.target.files?.[0])}/></div>
          <div className="ai-language-control"><label htmlFor="ai-language">Explain in</label><select id="ai-language" value={language} onChange={e=>setLanguage(e.target.value)}><option>English</option><option>Hinglish</option></select></div>
        </div>
        <div className="ai-topic-row"><label>Or enter a subject / topic</label><input value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Optional: DBMS, Java OOP, Human Anatomy…"/><button onClick={() => send('Teach me '+topic+' from the basics, with a clear learning path and examples.')}>Learn topic →</button></div>
        <div className="ai-mode-tabs">{[['chat','AI Chat'],['notes','Study Notes'],['flashcards','Flashcards'],['quiz','Practice Quiz']].map(([id,label])=><button key={id} className={mode===id?'active':''} onClick={()=>setMode(id)}>{label}</button>)}</div>
        <div className="ai-chat-panel">
          <div className="ai-chat-messages">{messages.map((message,index)=><article key={index} className={`ai-message ${message.role}`}><div className="ai-message-avatar">{message.role==='assistant'?'✦':(user?.name||'S').slice(0,1).toUpperCase()}</div><div className="ai-message-body"><small>{message.role==='assistant'?'QUIZTECH AI TUTOR':'YOU'}</small><div className="ai-message-content">{message.role === 'assistant' ? <AssistantContent content={message.content} /> : <p>{message.content}</p>}</div></div></article>)}{busy&&<article className="ai-message assistant"><div className="ai-message-avatar">✦</div><div className="ai-message-body"><small>QUIZTECH AI TUTOR</small><div className="ai-typing"><i/><i/><i/> Preparing your learning response…</div></div></article>}<div ref={endRef}/></div>
          {messages.length===1&&<div className="ai-quick-prompts">{quickPrompts.map(item=><button key={item.title} onClick={()=>send(item.prompt)}><span>{item.icon}</span><b>{item.title}</b><small>{item.prompt}</small></button>)}</div>}
          <div className="ai-composer"><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}}} placeholder={mode==='notes'?'Ask for structured notes…':mode==='flashcards'?'Ask for flashcards…':mode==='quiz'?'Ask for practice questions…':'Message your AI tutor…'} rows={2}/><button disabled={busy||!input.trim()} onClick={()=>send()}>{busy?'…':'➤'}</button><small>AI can make mistakes. Verify important academic information with your source material.</small></div>
        </div>
        {notice&&<div className={`ai-notice ${notice.toLowerCase().includes('could not')||notice.toLowerCase().includes('failed')||notice.toLowerCase().includes('please')?'error':''}`}>{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      </section>
    </div>
  </main>;
}
