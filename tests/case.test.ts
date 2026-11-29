import { test } from 'node:test';
import assert from 'node:assert/strict';
import { candidates, generateCase, placeCandidates, PLACES, publicCase, STOLEN, stolenIndex, tipFor } from '../src/shared/case';

const days: string[] = [];
for (let i = 0; i < 40; i++) days.push(new Date(Date.UTC(2026, 10, 28 + i)).toISOString().slice(0, 10));

test('every day has a case with exactly one thief and one hiding place', () => {
  for (const key of days) {
    const t0 = performance.now();
    const c = generateCase(key, 1);
    assert.ok(performance.now() - t0 < 3000, `${key} slow`);
    const clues = c.clues.map((p) => p.clue);
    assert.deepEqual(candidates(c.suspects, clues), [c.culprit], `${key} thief not unique`);
    assert.deepEqual(placeCandidates(clues), [c.hidden], `${key} place not unique`);
    assert.deepEqual(generateCase(key, 1), c, `${key} not deterministic`);
  }
});

test('you have to combine clues: no two clues name the thief', () => {
  for (const key of days) {
    const c = generateCase(key, 1);
    const sc = c.clues.map((p) => p.clue).filter((x) => x.kind !== 'notPlace' && x.kind !== 'placeAmong');
    for (let i = 0; i < sc.length; i++) for (let j = i + 1; j < sc.length; j++) assert.ok(candidates(c.suspects, [sc[i]!, sc[j]!]).length > 1, `${key}: two clues are enough`);
  }
});

test('every location has evidence, and the collectible is on a free spot', () => {
  for (const key of days.slice(0, 10)) {
    const c = generateCase(key, 1);
    for (const p of PLACES) assert.ok(c.clues.some((x) => x.place === p.id), `${key}: ${p.id} empty`);
    const spots = new Set([...c.clues, ...c.flavour].map((x) => `${x.place}${x.spot}`));
    assert.equal(spots.size, c.clues.length + c.flavour.length);
    assert.ok(!c.clues.some((x) => x.place === c.collectible.place && x.spot === c.collectible.spot));
  }
});

test('the public case never contains the answer', () => {
  const c = generateCase('2026-12-10', 1);
  const pub = JSON.stringify(publicCase(c));
  assert.ok(!pub.includes('"culprit"') && !pub.includes('"hidden"') && !pub.includes('"tips"'));
});

test('private tips are true, helpful, stable per player and vary between players', () => {
  const c = generateCase('2026-12-10', 1);
  const a = tipFor(c, 'alice');
  assert.deepEqual(tipFor(c, 'alice'), a);
  const tips = new Set(['alice', 'bob', 'carol', 'dan', 'eve', 'fay'].map((u) => tipFor(c, u).text));
  assert.ok(tips.size >= 2);
  for (const t of c.tips) {
    const sus = candidates(c.suspects, [t.clue]);
    assert.ok(sus.includes(c.culprit), 'a tip must never rule out the thief');
    assert.ok(placeCandidates([t.clue]).includes(c.hidden), 'a tip must never rule out the hiding place');
  }
});

test('witness tips never repeat a clue that is already in the case file', () => {
  for (let d = 0; d < 40; d++) {
    const key = new Date(Date.UTC(2026, 10, 28 + d)).toISOString().slice(0, 10);
    const c = generateCase(key, d + 1);
    const inCase = new Set(c.clues.map((p) => JSON.stringify(p.clue)));
    for (const t of c.tips) assert.ok(!inCase.has(JSON.stringify(t.clue)), `${key}: tip repeats a case clue`);
    assert.ok(c.tips.length >= 2, `${key}: too few tips`);
  }
});

test('the stolen item never repeats two nights running, and every week shows all of them', () => {
  for (let n = 2; n <= 120; n++) assert.notEqual(stolenIndex(n), stolenIndex(n - 1), `night ${n} repeats`);
  for (let w = 0; w < 15; w++) {
    const week = new Set(Array.from({ length: STOLEN.length }, (_, k) => stolenIndex(w * STOLEN.length + k + 1)));
    assert.equal(week.size, STOLEN.length);
  }
});
