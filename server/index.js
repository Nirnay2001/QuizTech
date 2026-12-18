import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'node:fs/promises';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

// Load the project-root .env reliably. Values in this file override stale
// Windows/user-level variables during local development. Production can use
// environment variables when no .env file is present.
try {
  const envPath = path.resolve(process.cwd(), '.env');
  const envText = (await fs.readFile(envPath, 'utf8')).replace(/^\uFEFF/, '');
  for (const rawLine of envText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
} catch (error) {
  if (error.code !== 'ENOENT') console.warn('Could not read project .env:', error.message);
}

const app = express();
const PORT = Number(process.env.API_PORT || process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'quiztech-local-development-secret-change-before-deployment';
const users = new Map();
const results = [];
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROCTOR_FILE = path.join(__dirname, 'data', 'proctoring-events.json');
let proctoringEvents = [];
try { proctoringEvents = JSON.parse(await fs.readFile(PROCTOR_FILE, 'utf8')); if (!Array.isArray(proctoringEvents)) proctoringEvents = []; } catch { proctoringEvents = []; }
async function saveProctoringEvents() { await fs.mkdir(path.dirname(PROCTOR_FILE), { recursive: true }); await fs.writeFile(PROCTOR_FILE, JSON.stringify(proctoringEvents, null, 2), 'utf8'); }

app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://127.0.0.1:5173' }));
app.use(express.json({ limit: '18mb' }));

// Opening the API root in a browser redirects to the QuizTech Vite app.
app.get('/', (_req, res) => res.redirect(302, process.env.WEB_ORIGIN || 'http://127.0.0.1:5173'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'QuizTech API' }));

// Basic proctoring event collection. Events are stored locally in server/data/proctoring-events.json.
function authenticateToken(req, res, next) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Authentication required.' });
  try { req.authUser = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ message: 'Invalid or expired session.' }); }
}
app.post('/api/proctoring/events', authenticateToken, async (req, res) => {
  try {
    const { attemptId, eventType, detail = '', occurredAt, studentName = 'Student', studentEmail = '' } = req.body || {};
    const allowed = new Set(['CAMERA_ENABLED', 'CAMERA_DISABLED', 'CAMERA_UNAVAILABLE', 'TAB_SWITCH', 'FULLSCREEN_ENTER', 'FULLSCREEN_EXIT', 'FULLSCREEN_UNAVAILABLE', 'FACE_DETECTED', 'FACE_NOT_DETECTED', 'MULTIPLE_FACES', 'FACE_MODEL_UNAVAILABLE', 'EXAM_STARTED', 'EXAM_FINISHED']);
    if (!attemptId || !allowed.has(eventType)) return res.status(400).json({ message: 'Invalid proctoring event.' });
    const event = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, attemptId: String(attemptId).slice(0, 100), eventType, detail: String(detail).slice(0, 500), occurredAt: occurredAt && !Number.isNaN(Date.parse(occurredAt)) ? new Date(occurredAt).toISOString() : new Date().toISOString(), studentName: String(studentName).slice(0, 120), studentEmail: String(studentEmail).slice(0, 180) };
    proctoringEvents.push(event);
    await saveProctoringEvents();
    res.status(201).json({ message: 'Proctoring event saved.', eventId: event.id });
  } catch (error) { console.error('Proctoring event save failed:', error); res.status(500).json({ message: 'Unable to save proctoring event.' }); }
});

app.get('/api/proctoring/reports', authenticateToken, (req, res) => {
  if (req.authUser.role !== 'teacher') return res.status(403).json({ message: 'Teacher access required.' });
  const { attemptId, email } = req.query;
  let records = proctoringEvents;
  if (attemptId) records = records.filter(event => event.attemptId === String(attemptId));
  if (email) records = records.filter(event => event.studentEmail.toLowerCase() === String(email).toLowerCase());
  res.json({ total: records.length, events: records.slice(-500) });
});



// AI Learning Studio: PDF/DOCX/TXT upload, grounded tutoring and saved sessions.
const learningDocuments = new Map(); // Source documents stay in server memory; they are not written to disk.
const LEARNING_HISTORY_FILE = path.join(__dirname, 'data', 'learning-sessions.json');
let learningSessions = [];
try { learningSessions = JSON.parse(await fs.readFile(LEARNING_HISTORY_FILE, 'utf8')); if (!Array.isArray(learningSessions)) learningSessions = []; } catch { learningSessions = []; }
async function saveLearningSessions() {
  await fs.mkdir(path.dirname(LEARNING_HISTORY_FILE), { recursive: true });
  await fs.writeFile(LEARNING_HISTORY_FILE, JSON.stringify(learningSessions, null, 2), 'utf8');
}
function decodeXmlText(xml) {
  return xml.replace(/<w:tab\b[^>]*\/>/g, '\t').replace(/<w:br\b[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim();
}
function extractDocxText(buffer) {
  // DOCX is a ZIP container. Read word/document.xml using Node's built-in zlib.
  const eocd = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('This DOCX file is not a valid Office document.');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    if (name === 'word/document.xml') {
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      const xml = method === 0 ? compressed.toString('utf8') : method === 8 ? inflateRawSync(compressed).toString('utf8') : '';
      if (!xml) throw new Error('This DOCX compression format is not supported.');
      return decodeXmlText(xml);
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('Could not find readable text in this DOCX file.');
}
function relevantChunks(text, query, maxChunks = 5) {
  const chunks = text.match(/[\s\S]{1,1800}(?:\s|$)/g) || [text];
  const terms = String(query || '').toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 2);
  return chunks.map((chunk, index) => ({ chunk, index, score: terms.reduce((n, term) => n + (chunk.toLowerCase().includes(term) ? 1 : 0), 0) }))
    .sort((a, b) => b.score - a.score || a.index - b.index).slice(0, maxChunks).map(x => x.chunk).join('\n\n');
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getGeminiModels() {
  const primary = String(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const configuredFallbacks = String(process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.8-flash')
    .split(',').map(value => value.trim()).filter(Boolean);
  return [...new Set([primary, ...configuredFallbacks])];
}

async function callGemini({ prompt, history = [], documentRecord, language = 'English' }) {
  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    throw Object.assign(new Error('AI service is not configured. Add GEMINI_API_KEY to the project-root .env file and restart the backend.'), { status: 503, code: 'AI_NOT_CONFIGURED' });
  }

  const system = `You are QuizTech AI Tutor, a careful academic study assistant. Reply in ${language}. For Hinglish, use natural Roman-script Hindi mixed with clear English technical terms. Explain concepts step by step, use headings and examples, and adapt to a college student. If an uploaded document is provided, prioritize it, cite its page/section only when known, and clearly say when the document does not contain an answer. Never invent document quotations or page numbers. If the question goes beyond the document, label the additional explanation as general knowledge. Use readable Markdown. For requested notes, summaries, flashcards or quizzes, produce a structured useful study artifact. For MCQs, include the answer key and explanations after the questions. Be complete but concise; do not stop mid-sentence. If the task requests a fixed number of questions, provide exactly that number and finish every answer.`;
  const contents = [];

  for (const item of history.slice(-8)) {
    if (!item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string') continue;
    contents.push({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content.slice(0, 6000) }]
    });
  }

  const userParts = [{ text: `${system}\n\nStudent request:\n${String(prompt).slice(0, 8000)}` }];
  if (documentRecord?.pdfBase64) {
    userParts.push({ inline_data: { mime_type: 'application/pdf', data: documentRecord.pdfBase64 } });
  } else if (documentRecord?.text) {
    userParts.push({ text: `\n\nRelevant extracted passages from uploaded document (${documentRecord.name}):\n${relevantChunks(documentRecord.text, prompt, 5).slice(0, 9000)}` });
  }
  contents.push({ role: 'user', parts: userParts });

  const models = getGeminiModels();
  const failures = [];
  for (const model of models) {
    // Retry transient overload/network errors twice with exponential backoff.
    for (let attempt = 0; attempt < 3; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 35000);
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey
            },
            body: JSON.stringify({
              contents,
              generationConfig: { temperature: 0.35, maxOutputTokens: 8192 }
            }),
            signal: controller.signal
          }
        );

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          const answer = (data.candidates?.[0]?.content?.parts || [])
            .map(part => part.text || '').join('\n').trim();
          if (!answer) {
            failures.push(`${model}: empty response`);
            break;
          }
          return { answer, model };
        }

        const message = data?.error?.message || `HTTP ${response.status}`;
        const transient = [408, 429, 500, 502, 503, 504].includes(response.status);
        failures.push(`${model}: HTTP ${response.status} - ${message}`);

        // Invalid credentials/project permissions are not fixed by changing models.
        if ([400, 401, 403].includes(response.status)) {
          throw Object.assign(new Error(message), {
            status: response.status,
            code: response.status === 403 ? 'GEMINI_PERMISSION' : 'GEMINI_AUTH'
          });
        }

        if (!transient) break;
        if (attempt < 2) await sleep(900 * (2 ** attempt) + Math.floor(Math.random() * 300));
        else break;
      } catch (error) {
        if (error.status) throw error;
        const message = error.name === 'AbortError' ? 'request timed out after 35 seconds' : error.message;
        failures.push(`${model}: ${message}`);
        if (attempt < 2) await sleep(900 * (2 ** attempt) + Math.floor(Math.random() * 300));
      } finally {
        clearTimeout(timeout);
      }
    }
    // If this model is overloaded/unavailable, continue to the next configured model.
  }

  console.error('Gemini model attempts failed:', failures.join(' | '));
  throw Object.assign(
    new Error('QuizTech could not get a response from the configured Gemini models. The service may be temporarily overloaded. Please retry in a moment.'),
    { status: 503, code: 'GEMINI_MODELS_UNAVAILABLE', details: failures }
  );
}

app.post('/api/learning/upload', authenticateToken, async (req, res) => {
  try {
    const { name, mimeType, data } = req.body || {};
    if (!name || typeof data !== 'string') return res.status(400).json({ message: 'Choose a document to upload.' });
    const extension = path.extname(String(name)).toLowerCase();
    if (!['.pdf', '.docx', '.txt', '.md'].includes(extension)) return res.status(400).json({ message: 'Only PDF, DOCX, TXT and Markdown files are supported.' });
    const bytes = Buffer.from(data, 'base64');
    if (!bytes.length || bytes.length > 12 * 1024 * 1024) return res.status(413).json({ message: 'File must be between 1 byte and 12 MB.' });
    let text = '';
    let pdfBase64 = '';
    if (extension === '.pdf') {
      if (mimeType && mimeType !== 'application/pdf') return res.status(400).json({ message: 'The selected PDF file has an invalid content type.' });
      if (bytes.subarray(0, 4).toString() !== '%PDF') return res.status(400).json({ message: 'This file does not appear to be a valid PDF.' });
      pdfBase64 = bytes.toString('base64');
    } else if (extension === '.docx') text = extractDocxText(bytes);
    else text = bytes.toString('utf8').replace(/\u0000/g, '').slice(0, 100000);
    if (extension !== '.pdf' && !text.trim()) return res.status(422).json({ message: 'No readable text was found in this document.' });
    const documentId = `${req.authUser.id}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    learningDocuments.set(documentId, { ownerId: String(req.authUser.id), name: String(name).slice(0, 180), type: extension.slice(1), text, pdfBase64, createdAt: new Date().toISOString() });
    res.status(201).json({ message: 'Document ready for AI learning.', documentId, name: String(name).slice(0, 180), type: extension.slice(1) });
  } catch (error) { res.status(400).json({ message: error.message || 'Could not read this document.' }); }
});
app.post('/api/learning/chat', authenticateToken, async (req, res) => {
  try {
    const { documentId = '', topic = '', language = 'English', messages = [], mode = 'chat' } = req.body || {};
    if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ message: 'Enter a question for your AI Tutor.' });
    const latest = messages[messages.length - 1];
    if (latest?.role !== 'user' || typeof latest.content !== 'string' || !latest.content.trim()) return res.status(400).json({ message: 'Invalid student message.' });
    const doc = documentId ? learningDocuments.get(String(documentId)) : null;
    if (documentId && (!doc || doc.ownerId !== String(req.authUser.id))) return res.status(404).json({ message: 'This uploaded document session has expired. Please upload the document again.' });
    const prompt = `${topic ? `Student-selected subject/topic: ${String(topic).slice(0, 300)}\n` : ''}${doc ? 'Answer using the uploaded source where relevant.\n' : 'No document or topic was supplied; answer as a general-purpose study assistant.\n'}Learning mode: ${String(mode).slice(0, 30)}.\n${latest.content}`;
    const result = await callGemini({ prompt, history: messages.slice(0, -1), documentRecord: doc, language: language === 'Hinglish' ? 'Hinglish' : 'English' });
    res.json({ answer: result.answer, model: result.model });
  } catch (error) { console.error('AI Learning request failed:', error.message); res.status(error.status || 500).json({ message: error.message || 'AI Tutor could not respond.' }); }
});
app.get('/api/learning/history', authenticateToken, (req, res) => {
  const sessions = learningSessions.filter(item => item.userId === String(req.authUser.id)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 30).map(({ userId, ...safe }) => safe);
  res.json({ sessions });
});
app.post('/api/learning/history', authenticateToken, async (req, res) => {
  try {
    const { sessionId, title = 'AI Learning Session', language = 'English', messages = [], documentName = '' } = req.body || {};
    if (!sessionId || !Array.isArray(messages)) return res.status(400).json({ message: 'Invalid learning session.' });
    const safeMessages = messages.slice(-40).filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 12000) }));
    const now = new Date().toISOString();
    const record = { sessionId: String(sessionId).slice(0, 100), userId: String(req.authUser.id), title: String(title).slice(0, 180), language: language === 'Hinglish' ? 'Hinglish' : 'English', documentName: String(documentName).slice(0, 180), messages: safeMessages, updatedAt: now };
    const index = learningSessions.findIndex(item => item.sessionId === record.sessionId && item.userId === record.userId);
    if (index >= 0) learningSessions[index] = record; else learningSessions.push(record);
    learningSessions = learningSessions.slice(-1000);
    await saveLearningSessions();
    const sessions = learningSessions.filter(item => item.userId === record.userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 30).map(({ userId, ...safe }) => safe);
    res.json({ message: 'Learning session saved.', sessions });
  } catch (error) { res.status(500).json({ message: 'Could not save learning history.' }); }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'student' } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({ message: 'Enter name, valid email and a password of at least 6 characters.' });
    }
    const key = email.trim().toLowerCase();
    if (users.has(key)) return res.status(409).json({ message: 'An account with this email already exists.' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = { id: String(Date.now()), name: name.trim(), email: key, role: role === 'teacher' ? 'teacher' : 'student', passwordHash };
    users.set(key, user);
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    res.status(201).json({ message: 'Account created successfully.', token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch { res.status(500).json({ message: 'Unable to create account.' }); }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = users.get(String(email || '').trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ message: 'Incorrect email or password. Register an account first.' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ message: 'Login successful.', token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/results', (req, res) => {
  const { name, subject, score, total, percentage, grade } = req.body || {};
  if (!name || !subject || !Number.isFinite(score) || !Number.isFinite(total) || total < 1) {
    return res.status(400).json({ message: 'Invalid quiz result.' });
  }
  const record = { id: String(Date.now()), name, subject, score, total, percentage, grade, createdAt: new Date().toISOString() };
  results.push(record);
  res.status(201).json({ message: 'Result saved.', result: record });
});

app.get('/api/leaderboard', (_req, res) => {
  res.json(results.slice().sort((a, b) => b.percentage - a.percentage).slice(0, 10));
});

app.listen(PORT, '127.0.0.1', () => console.log(`QuizTech API running at http://127.0.0.1:${PORT}`));
