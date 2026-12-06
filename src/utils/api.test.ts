import test from 'node:test';
import assert from 'node:assert/strict';
import { assertEventStreamResponse, parseJsonResponse, parseSseDataLine } from './api';

test('parseJsonResponse parses valid JSON payloads', async () => {
  const res = new Response(JSON.stringify({ ok: true, items: [1, 2] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  const data = await parseJsonResponse<{ ok: boolean; items: number[] }>(res);
  assert.equal(data.ok, true);
  assert.deepEqual(data.items, [1, 2]);
});

test('parseJsonResponse surfaces clean error when server returns HTML doctype', async () => {
  const res = new Response('<!doctype html><html><body>SPA fallback</body></html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  });
  await assert.rejects(
    () => parseJsonResponse(res),
    /returned an HTML page instead of JSON \(HTTP 200\)/i
  );
});

test('parseJsonResponse extracts backend JSON error message on non-2xx responses', async () => {
  const res = new Response(JSON.stringify({ error: 'GROQ_API_KEY is not configured.' }), {
    status: 503,
    headers: { 'content-type': 'application/json' },
  });
  await assert.rejects(() => parseJsonResponse(res), /GROQ_API_KEY is not configured\./);
});

test('assertEventStreamResponse rejects HTML responses even on HTTP 200', async () => {
  const htmlRes = new Response('<!doctype html><html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  });
  await assert.rejects(
    () => assertEventStreamResponse(htmlRes),
    /HTML page instead of an event stream/i
  );

  const sseRes = new Response('event: status\ndata: {}\n\n', {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
  await assertEventStreamResponse(sseRes);
});

test('parseSseDataLine safely ignores malformed SSE payloads', () => {
  assert.deepEqual(parseSseDataLine('{"detail":"Thinking"}'), { detail: 'Thinking' });
  assert.equal(parseSseDataLine('<!doctype html>'), null);
  assert.equal(parseSseDataLine(''), null);
});
