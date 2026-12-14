import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, parseJsonl } from '../src/stats.ts';

test('parseJsonl skips blank lines and counts invalid rows', () => {
  const text = `${JSON.stringify({ id: 'a', label: 'archive' })}

not json
[]
${JSON.stringify({ id: 'b' })}`;
  const parsed = parseJsonl(text);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.blankLines, 1);
  assert.equal(parsed.invalidLines, 2);
});

test('computeStats counts string labels and field coverage', () => {
  const rows = [
    { id: 'a', label: 'archive', bytes: 10 },
    { id: 'b', label: 'cold', bytes: 20, source: 'disk' },
    { id: 'c', bytes: 30 },
  ];
  const stats = computeStats(rows);
  assert.equal(stats.total, 3);
  assert.deepEqual(stats.labels, { archive: 1, cold: 1 });
  assert.equal(stats.unlabeled, 1);
  const bytes = stats.fields.find((field) => field.key === 'bytes');
  assert.equal(bytes?.present, 3);
  assert.equal(bytes?.missing, 0);
  const source = stats.fields.find((field) => field.key === 'source');
  assert.equal(source?.present, 1);
  assert.equal(source?.missing, 2);
});

test('computeStats expands label arrays and ignores empty labels', () => {
  const rows = [
    { label: ['archive', 'cold'] },
    { label: [] },
    { label: '  ' },
  ];
  const stats = computeStats(rows);
  assert.deepEqual(stats.labels, { archive: 1, cold: 1 });
  assert.equal(stats.unlabeled, 2);
});
