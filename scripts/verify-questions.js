import { questionBank } from '../data/questions.js';
import '../data/expandQuestionBank.js';

let failures = 0;
for (const [topic, questions] of Object.entries(questionBank)) {
  const seen = new Set();
  for (const [index, item] of questions.entries()) {
    const label = `${topic} question ${index + 1}`;
    const normalized = String(item.question || '').trim().toLowerCase();
    if (!normalized) { console.error(`FAIL ${label}: missing question text`); failures++; }
    else if (seen.has(normalized)) { console.error(`FAIL ${label}: duplicate question`); failures++; }
    seen.add(normalized);
    if (!Array.isArray(item.options) || item.options.length !== 4) { console.error(`FAIL ${label}: expected exactly four options`); failures++; }
    else if (new Set(item.options).size !== 4) { console.error(`FAIL ${label}: duplicate options`); failures++; }
    if (!item.options?.includes(item.correctAnswer)) { console.error(`FAIL ${label}: correct answer is not one of the options`); failures++; }
  }
  if (questions.length < 40) { console.error(`FAIL ${topic}: only ${questions.length} questions; 40 required`); failures++; }
  else console.log(`PASS ${topic}: ${questions.length} questions, ${seen.size} distinct stems`);
}
if (failures) process.exit(1);
console.log('All question-bank structure checks passed.');
