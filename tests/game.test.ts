import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryKv } from '../src/server/core/store';
import { accuse, buildState, collect, getCase, shareTip, vote, type Deps, type Ident } from '../src/server/core/game';
import { PLACES } from '../src/shared/case';

function setup(day: string) {
  const kv = memoryKv();
  let who: Ident | null = { userId: 't2_a', name: 'alice' };
  let today = day;
  const flairs: string[] = [];
  const posts: string[] = [];
  const deps: Deps = { kv, now: () => new Date(`${today}T20:00:00Z`), ident: async () => who, broadcast: async () => {}, setFlair: async (_n, t) => void flairs.push(t) };
  return { deps, kv, flairs, posts, as: (w: Ident | null) => (who = w), setDay: (d: string) => (today = d) };
}
const KEY = '2026-12-10';

test('the answer never reaches players before they close the case', async () => {
  const t = setup(KEY);
  const st = await buildState(t.deps, KEY, { userId: 't2_a', name: 'alice' });
  assert.equal(st.reveal, null);
  const json = JSON.stringify(st);
  assert.ok(!json.includes('"culprit"') && !json.includes('"hidden"'));
  assert.ok(st.tip.length > 10);
});

test('three accusations, honest feedback, then the case closes', async () => {
  const t = setup(KEY);
  const c = await getCase(t.kv, KEY);
  const wrongWho = c.suspects.find((s) => s.id !== c.culprit)!.id;
  const wrongPlace = PLACES.find((p) => p.id !== c.hidden)!.id;
  const a1 = await accuse(t.deps, KEY, { who: wrongWho, place: c.hidden });
  assert.deepEqual([a1.accusation.rightWho, a1.accusation.rightPlace, a1.done], [false, true, false]);
  const a2 = await accuse(t.deps, KEY, { who: c.culprit, place: wrongPlace });
  assert.deepEqual([a2.accusation.rightWho, a2.accusation.rightPlace, a2.done], [true, false, false]);
  const a3 = await accuse(t.deps, KEY, { who: wrongWho, place: wrongPlace });
  assert.equal(a3.done, true);
  assert.equal(a3.state.me.result!.solved, false);
  assert.equal(a3.state.reveal!.culprit, c.culprit);
  await assert.rejects(accuse(t.deps, KEY, { who: c.culprit, place: c.hidden }), /already closed/);
});

test('solving: score, leaderboard, streak, flair', async () => {
  const t = setup(KEY);
  const c = await getCase(t.kv, KEY);
  await collect(t.deps, KEY, c.collectible.place, c.collectible.spot);
  const wrongWho = c.suspects.find((s) => s.id !== c.culprit)!.id;
  await accuse(t.deps, KEY, { who: wrongWho, place: c.hidden });
  const r = await accuse(t.deps, KEY, { who: c.culprit, place: c.hidden, seconds: 90 });
  assert.equal(r.done, true);
  assert.deepEqual(r.state.me.result, { solved: true, wrong: 1, score: 800, found: true, seconds: 90 });
  assert.deepEqual(r.state.stats.top, [{ name: 'alice', score: 800 }]);
  assert.equal(r.state.stats.rank, 1);
  assert.equal(r.state.me.streak, 1);
  assert.equal(r.state.stats.dist['2'], 1);
  assert.match(t.flairs[0]!, /Detective/);
});

test('bad accusations are refused and cost nothing', async () => {
  const t = setup(KEY);
  await assert.rejects(accuse(t.deps, KEY, { who: 'santa', place: 'square' }), /Choose a suspect/);
  await assert.rejects(accuse(t.deps, KEY, { who: 'clara', place: 'moon' }), /Choose a suspect/);
  const st = await buildState(t.deps, KEY, { userId: 't2_a', name: 'alice' });
  assert.equal(st.me.accusations.length, 0);
  t.as(null);
  await assert.rejects(accuse(t.deps, KEY, { who: 'clara', place: 'square' }), /Log in/);
});

test('the suspicion meter counts one hunch per detective and drops it once they accuse', async () => {
  const t = setup(KEY);
  const c = await getCase(t.kv, KEY);
  const [s1, s2] = c.suspects;
  await vote(t.deps, KEY, s1!.id);
  t.as({ userId: 't2_b', name: 'bob' });
  await vote(t.deps, KEY, s1!.id);
  let sus = await vote(t.deps, KEY, s2!.id); // bob changes his mind
  assert.deepEqual(sus, { [s1!.id]: 1, [s2!.id]: 1 });
  t.as({ userId: 't2_a', name: 'alice' });
  await accuse(t.deps, KEY, { who: c.culprit, place: c.hidden });
  sus = (await buildState(t.deps, KEY, null)).stats.suspicion;
  assert.deepEqual(sus, { [s2!.id]: 1 });
});

test('collectibles: only the real spot, counted once', async () => {
  const t = setup(KEY);
  const c = await getCase(t.kv, KEY);
  await assert.rejects(collect(t.deps, KEY, 'nowhere', 0), /Nothing hidden/);
  await collect(t.deps, KEY, c.collectible.place, c.collectible.spot);
  await collect(t.deps, KEY, c.collectible.place, c.collectible.spot);
  const st = await buildState(t.deps, KEY, { userId: 't2_a', name: 'alice' });
  assert.equal(st.me.found, true);
  assert.equal(st.me.collection[c.collectible.id], 1);
});

test('sharing a tip: once a day, appears on the board', async () => {
  const t = setup(KEY);
  const posted: string[] = [];
  await shareTip(t.deps, KEY, async (x) => void posted.push(x));
  await assert.rejects(shareTip(t.deps, KEY, async (x) => void posted.push(x)), /already shared/);
  assert.equal(posted.length, 1);
  const st = await buildState(t.deps, KEY, { userId: 't2_a', name: 'alice' });
  assert.equal(st.stats.board[0]!.name, 'alice');
  assert.ok(posted[0]!.includes(st.stats.board[0]!.text));
});
