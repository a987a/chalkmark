// Run: npm test  (Node's built-in runner; Node strips the TS types)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, countTags, daysPerWeek, fontLabel, inRange, maxBy, weekOf, type Entry } from './logic.ts';

const e = (date: string, data: any, type = 'climb'): Entry => ({ id: date + Math.random(), type, date, createdAt: 0, data });

test('grade conversion', () => {
  assert.equal(fontLabel(0), '4');
  assert.equal(fontLabel(6), '7A');
  assert.equal(fontLabel(17), '9A');
});

test('dates: week starts Monday, month/year rollover', () => {
  assert.equal(weekOf('2026-12-15'), '2026-12-14'); // Tue → Mon
  assert.equal(weekOf('2026-12-20'), '2026-12-14'); // Sun → previous Mon
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
});

test('maxBy: hardest send per week ignores non-sends', () => {
  const list = [
    e('2026-12-14', { grade: 5, sent: true }),
    e('2026-12-15', { grade: 7, sent: false }),
    e('2026-12-16', { grade: 6, sent: true }),
    e('2026-12-08', { grade: 4, sent: true }),
  ];
  const pts = maxBy(list, x => weekOf(x.date), x => (x.data.sent ? x.data.grade : null));
  assert.deepEqual(pts, [
    { key: '2026-12-07', value: 4 },
    { key: '2026-12-14', value: 6 },
  ]);
});

test('countTags: multi tags, single tag, missing', () => {
  const list = [e('2026-12-01', { s: ['Power', 'Crimp'] }), e('2026-12-02', { s: 'Power' }), e('2026-12-03', {})];
  assert.deepEqual(countTags(list, x => x.data.s), [
    { key: 'Power', value: 2 },
    { key: 'Crimp', value: 1 },
  ]);
});

test('daysPerWeek counts distinct days and fills empty weeks', () => {
  const list = [e('2026-12-01', {}), e('2026-12-01', {}, 'hang'), e('2026-12-03', {}), e('2026-12-15', {})];
  assert.deepEqual(daysPerWeek(list, '2026-11-01', '2026-12-15'), [
    { key: '2026-11-30', value: 2 },
    { key: '2026-12-07', value: 0 },
    { key: '2026-12-14', value: 1 },
  ]);
});

test('inRange keeps only entries in the window', () => {
  const list = [e('2026-01-01', {}), e('2026-12-10', {}), e('2026-12-16', {})];
  assert.equal(inRange(list, '4W', '2026-12-15').length, 1);
  assert.equal(inRange(list, 'All', '2026-12-15').length, 2);
});

// ---------- saved-data safety ----------
import { mergeEntries, SCHEMA, upgrade } from './logic.ts';

test('upgrade: first-release bare array becomes the current format', () => {
  const doc = upgrade([e('2026-12-15', { grade: 3 })]);
  assert.equal(doc.version, SCHEMA);
  assert.equal(doc.entries.length, 1);
  assert.equal(doc.entries[0].data.grade, 3);
});

test('upgrade: current format passes through unchanged', () => {
  const entries = [e('2026-12-15', { grade: 3 })];
  assert.deepEqual(upgrade({ version: SCHEMA, entries }), { version: SCHEMA, entries });
});

test('upgrade: refuses data from a newer app version instead of dropping it', () => {
  assert.throws(() => upgrade({ version: SCHEMA + 1, entries: [] }), /newer/);
});

test('upgrade: refuses things that are not a Chalkmark log', () => {
  assert.throws(() => upgrade({ hello: 1 }), /Not a Chalkmark/);
  assert.throws(() => upgrade(null), /Not a Chalkmark/);
});

test('upgrade: skips broken rows but keeps good ones and unknown types', () => {
  const good = e('2026-12-15', {}, 'futureType');
  const doc = upgrade({ version: SCHEMA, entries: [good, { id: 5 }, null] });
  assert.deepEqual(doc.entries, [good]);
});

test('mergeEntries: adds new ids, never overwrites or removes existing', () => {
  const a = { ...e('2026-12-01', { grade: 1 }), id: 'a' };
  const b = { ...e('2026-12-02', { grade: 2 }), id: 'b' };
  const aChanged = { ...a, data: { grade: 9 } };
  const res = mergeEntries([a], [aChanged, b]);
  assert.equal(res.added, 1);
  assert.deepEqual(res.entries, [a, b]);
});
