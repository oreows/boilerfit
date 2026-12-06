import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeScitePapers, validateSciteEndpoint } from './scite.ts';

test('validateSciteEndpoint blocks localhost and private IP ranges and allows https scite', () => {
  assert.equal(validateSciteEndpoint('https://api.scite.ai/api_partner/search').valid, true);
  assert.equal(validateSciteEndpoint('http://api.scite.ai/search').valid, false);
  assert.equal(validateSciteEndpoint('https://localhost:8080/search').valid, false);
  assert.equal(validateSciteEndpoint('https://127.0.0.1/search').valid, false);
  assert.equal(validateSciteEndpoint('https://169.254.169.254/latest').valid, false);
  assert.equal(validateSciteEndpoint('https://192.168.1.10/test').valid, false);
});

test('normalizeScitePapers handles results and tallies across Scite response shapes', () => {
  const papers = normalizeScitePapers({
    results: [
      {
        title: 'Creatine supplementation and muscle hypertrophy',
        authors: [{ given: 'Richard', family: 'Kreider' }, 'Darren Candow'],
        year: 2021,
        doi: '10.1186/s12970-021-00412-w',
        tally: { supporting: 14, mentioning: 52, contrasting: 1 },
      },
    ],
  });

  assert.equal(papers.length, 1);
  assert.equal(papers[0].authors[0], 'Richard Kreider');
  assert.equal(papers[0].authors[1], 'Darren Candow');
  assert.equal(papers[0].supporting, 14);
  assert.equal(papers[0].mentioning, 52);
  assert.equal(papers[0].contrasting, 1);
  assert.match(papers[0].url || '', /scite\.ai\/reports/);
});
