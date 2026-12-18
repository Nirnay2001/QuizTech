import fs from 'node:fs';
import path from 'node:path';

const envPath = path.resolve(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error('RESULT: .env file not found at', envPath);
  process.exit(1);
}
const envText = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
for (const rawLine of envText.split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
  if (!match) continue;
  let value = match[2].trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
  process.env[match[1]] = value;
}

const key = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
const primary = String(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
const fallbacks = String(process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.8-flash').split(',').map(x => x.trim()).filter(Boolean);
const models = [...new Set([primary, ...fallbacks])];

if (!key || /your_google|paste_|placeholder/i.test(key)) {
  console.error('RESULT: GEMINI_API_KEY is missing or still a placeholder in the project-root .env file.');
  process.exit(1);
}

console.log('ENV FILE: found');
console.log('API KEY: present (value hidden)');
console.log('MODELS TO TEST:', models.join(', '));

let passed = false;
for (const model of models) {
  console.log(`Testing ${model}...`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: QuizTech connection OK' }] }],
        generationConfig: { maxOutputTokens: 24, temperature: 0 }
      }),
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      const answer = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      console.log('RESULT: SUCCESS');
      console.log('WORKING MODEL:', model);
      console.log('MODEL RESPONSE:', answer || '(empty response)');
      passed = true;
      break;
    }
    console.log(`RESULT: ${model} returned HTTP ${response.status}`);
    console.log('GOOGLE MESSAGE:', data?.error?.message || 'No message returned.');
    if ([400, 401, 403].includes(response.status)) {
      console.error('This is a key/project permission problem; trying another model will not fix it.');
      process.exitCode = 1;
      break;
    }
  } catch (error) {
    console.log(`RESULT: ${model} failed: ${error.name === 'AbortError' ? 'timed out after 25 seconds' : error.message}`);
  } finally {
    clearTimeout(timeout);
  }
}
if (!passed) {
  console.error('No configured model responded successfully. Check Google AI Studio usage/availability and try again later.');
  process.exitCode = 1;
}
