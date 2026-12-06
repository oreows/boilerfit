import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCoachSystemInstruction,
  buildPlanSystemInstruction,
  DEFAULT_GROQ_MODEL,
  getGroqModel,
  MASTER_HEALTH_SYSTEM_PROMPT,
  parseGroqJsonPayload,
} from './groq.ts';

test('master health system prompt is embedded in both Groq plan generation and coach chat instructions', () => {
  assert.match(MASTER_HEALTH_SYSTEM_PROMPT, /BoilerFit/);
  assert.match(MASTER_HEALTH_SYSTEM_PROMPT, /ONLY fulfill requests directly related to health, fitness/i);

  const planPrompt = buildPlanSystemInstruction();
  assert.ok(planPrompt.startsWith(MASTER_HEALTH_SYSTEM_PROMPT));
  assert.match(planPrompt, /isValidFitnessRequest/);

  const coachPrompt = buildCoachSystemInstruction('MON [Push]: Barbell Bench Press (3x6-8)');
  assert.ok(coachPrompt.startsWith(MASTER_HEALTH_SYSTEM_PROMPT));
  assert.match(coachPrompt, /Barbell Bench Press/);
});

test('parseGroqJsonPayload strips markdown fences and rejects non-JSON HTML safely', () => {
  const fenced = parseGroqJsonPayload('```json\n{"isValidFitnessRequest":true,"days":[]}\n```');
  assert.equal(fenced.isValidFitnessRequest, true);
  assert.deepEqual(fenced.days, []);

  assert.throws(
    () => parseGroqJsonPayload('<!doctype html><html><body>Bad Gateway</body></html>'),
    /non-JSON schedule response/i
  );
});

test('getGroqModel defaults to llama-3.3-70b-versatile and honors GROQ_MODEL override', () => {
  const prev = process.env.GROQ_MODEL;
  delete process.env.GROQ_MODEL;
  assert.equal(getGroqModel(), DEFAULT_GROQ_MODEL);

  process.env.GROQ_MODEL = 'llama-3.1-8b-instant';
  assert.equal(getGroqModel(), 'llama-3.1-8b-instant');

  if (prev === undefined) {
    delete process.env.GROQ_MODEL;
  } else {
    process.env.GROQ_MODEL = prev;
  }
});
