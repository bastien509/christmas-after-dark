import { badgeFor, COLLECTIBLES, generateCase, MAX_ACCUSATIONS, PEOPLE, personName, placeRef, PLACES, publicCase, scoreFor, tipFor, type CaseFile, type PersonId, type PlaceId } from '../../shared/case';
import type { Accusation, AccuseResponse, BoardTip, Me, MyResult, Reveal, StateResponse, Stats } from '../../shared/api';
import type { Kv } from './store';

export type Ident = { userId: string; name: string };
export type Deps = {
  kv: Kv;
  now: () => Date;
  ident: () => Promise<Ident | null>;
  broadcast: (channel: string, msg: unknown) => Promise<void>;
  setFlair: (name: string, text: string) => Promise<void>;
};

export const LAUNCH_KEY = '2026-11-28';
const DAY = 86_400_000;
const KEEP = 60 * 60 * 24 * 120;

export const dayKey = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (key: string, n: number) => dayKey(new Date(Date.parse(`${key}T00:00:00Z`) + n * DAY));
export const caseNum = (key: string) => Math.max(1, Math.round((Date.parse(`${key}T00:00:00Z`) - Date.parse(`${LAUNCH_KEY}T00:00:00Z`)) / DAY) + 1);
export const isDayKey = (k: unknown): k is string => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(Date.parse(`${k}T00:00:00Z`));
export const channelFor = (key: string) => `afterdark_${key.replace(/[^a-z0-9_-]/gi, '_')}`;
export const resolveKey = (postKey: unknown, now: Date) => (isDayKey(postKey) && postKey <= dayKey(now) ? postKey : dayKey(now));

export function dayLabel(key: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  const m = d.getUTCMonth(), day = d.getUTCDate();
  if (m === 11 && day === 24) return 'Christmas Eve';
  if (m === 11 && day === 25) return 'Christmas Night';
  if (m === 11 && day < 24) return `${24 - day} night${24 - day === 1 ? '' : 's'} before Christmas`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export class GameError extends Error {
  constructor(public status: 400 | 401 | 404, message: string) {
    super(message);
  }
}

export async function getCase(kv: Kv, key: string): Promise<CaseFile> {
  const raw = await kv.get(`case:${key}`);
  if (raw) return JSON.parse(raw) as CaseFile;
  const c = generateCase(key, caseNum(key));
  await kv.set(`case:${key}`, JSON.stringify(c));
  return c;
}

type UserRow = { name: string; streak: number; best: number; last: string; solves: number };
async function readUser(kv: Kv, uid: string): Promise<UserRow> {
  const h = await kv.hGetAll(`u:${uid}`);
  return { name: h.name ?? '', streak: Number(h.streak ?? 0), best: Number(h.best ?? 0), last: h.last ?? '', solves: Number(h.solves ?? 0) };
}
async function accusationsOf(kv: Kv, key: string, uid: string): Promise<Accusation[]> {
  const raw = await kv.hGet(`d:${key}:acc`, uid);
  return raw ? (JSON.parse(raw) as Accusation[]) : [];
}
const num = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v)]));

export function revealOf(c: CaseFile): Reveal {
  return { culprit: c.culprit, hidden: c.hidden, keyClues: c.clues.map((p) => p.text) };
}

export async function buildState(deps: Deps, key: string, who: Ident | null): Promise<StateResponse> {
  const kv = deps.kv;
  const c = await getCase(kv, key);
  const today = dayKey(deps.now());
  let me: Me = { loggedIn: false, name: null, streak: 0, best: 0, solves: 0, badge: null, accusations: [], result: null, found: false, vote: null, collection: {}, tipShared: false };
  if (who) {
    const u = await readUser(kv, who.userId);
    const res = await kv.hGet(`d:${key}:res`, who.userId);
    const alive = u.last === today || u.last === addDays(today, -1);
    const badge = badgeFor(u.best);
    me = {
      loggedIn: true,
      name: who.name,
      streak: alive ? u.streak : 0,
      best: u.best,
      solves: u.solves,
      badge: badge ? `${badge.icon} ${badge.name}` : null,
      accusations: await accusationsOf(kv, key, who.userId),
      result: res ? (JSON.parse(res) as MyResult) : null,
      found: !!(await kv.hGet(`d:${key}:found`, who.userId)),
      vote: ((await kv.hGet(`d:${key}:vote`, who.userId)) as PersonId | undefined) ?? null,
      collection: num(await kv.hGetAll(`u:${who.userId}:items`)),
      tipShared: !!(await kv.hGet(`d:${key}:tipby`, who.userId)),
    };
  }
  const [players, solved, dist, sus] = await Promise.all([kv.get(`d:${key}:players`), kv.get(`d:${key}:solved`), kv.hGetAll(`d:${key}:dist`), kv.hGetAll(`d:${key}:sus`)]);
  const tipRows = await kv.zRangeDesc(`d:${key}:tips`, 0, 11);
  const tipText = tipRows.length ? await kv.hGetAll(`d:${key}:tiptext`) : {};
  const board: BoardTip[] = tipRows.map((t) => ({ name: t.member, text: tipText[t.member] ?? '' })).filter((t) => t.text);
  const top = (await kv.zRangeDesc(`d:${key}:lb`, 0, 9)).map((r) => ({ name: r.member, score: Math.floor(r.score / 100_000) }));
  const rank = who && me.result ? ((await kv.zRank(`d:${key}:lb`, who.name)) ?? null) : null;
  const lbSize = rank !== null ? await kv.zCard(`d:${key}:lb`) : 0;
  const stats: Stats = {
    players: Number(players ?? 0),
    solved: Number(solved ?? 0),
    dist: num(dist),
    suspicion: Object.fromEntries(Object.entries(num(sus)).filter(([, v]) => v > 0)),
    board,
    top,
    rank: rank === null ? null : lbSize - rank, // zset is ascending; best = 1
  };
  return {
    case: publicCase(c),
    dayLabel: dayLabel(key),
    todayKey: today,
    isToday: key === today,
    tip: tipFor(c, who?.userId ?? 'guest').text,
    me,
    stats,
    reveal: me.result ? revealOf(c) : null,
    channel: channelFor(key),
  };
}

const isPerson = (x: unknown): x is PersonId => typeof x === 'string' && PEOPLE.some((p) => p.id === x);
const isPlace = (x: unknown): x is PlaceId => typeof x === 'string' && PLACES.some((p) => p.id === x);

/** One accusation: who did it and where the object is hidden. Checked and counted on the server. */
export async function accuse(deps: Deps, key: string, body: { who?: unknown; place?: unknown; seconds?: unknown }): Promise<AccuseResponse> {
  const who = await deps.ident();
  if (!who) throw new GameError(401, 'Log in to make an accusation.');
  if (!isPerson(body.who) || !isPlace(body.place)) throw new GameError(400, 'Choose a suspect and a hiding place.');
  const kv = deps.kv;
  const c = await getCase(kv, key);
  if (!c.suspects.some((s) => s.id === body.who)) throw new GameError(400, 'That person isn’t a suspect today.');
  if (await kv.hGet(`d:${key}:res`, who.userId)) throw new GameError(400, 'You already closed this case.');
  const n = await kv.hIncrBy(`d:${key}:acount`, who.userId, 1); // serialises double taps
  await kv.expire(`d:${key}:acount`, KEEP);
  if (n > MAX_ACCUSATIONS) throw new GameError(400, 'No accusations left today.');
  const acc: Accusation = { who: body.who, place: body.place, rightWho: body.who === c.culprit, rightPlace: body.place === c.hidden };
  const list = [...(await accusationsOf(kv, key, who.userId)), acc];
  await kv.hSet(`d:${key}:acc`, { [who.userId]: JSON.stringify(list) });
  await kv.expire(`d:${key}:acc`, KEEP);
  const solved = acc.rightWho && acc.rightPlace;
  const done = solved || n >= MAX_ACCUSATIONS;
  if (done) {
    const seconds = Math.max(0, Math.min(99_999, Math.round(Number(body.seconds) || 0)));
    await finish(deps, key, c, who, solved, n - 1, seconds);
  }
  return { accusation: acc, done, state: await buildState(deps, key, who) };
}

async function finish(deps: Deps, key: string, c: CaseFile, who: Ident, solved: boolean, wrong: number, seconds: number) {
  const kv = deps.kv;
  const found = !!(await kv.hGet(`d:${key}:found`, who.userId));
  const score = scoreFor(solved, wrong, found);
  const result: MyResult = { solved, wrong, score, found, seconds };
  await kv.hSet(`d:${key}:res`, { [who.userId]: JSON.stringify(result) });
  await kv.hIncrBy(`d:${key}:dist`, solved ? String(wrong + 1) : 'x', 1);
  const players = await kv.incrBy(`d:${key}:players`, 1);
  const solvedCount = solved ? await kv.incrBy(`d:${key}:solved`, 1) : Number((await kv.get(`d:${key}:solved`)) ?? 0);
  if (solved) await kv.zAdd(`d:${key}:lb`, who.name, score * 100_000 + (99_999 - seconds));
  // the detective's hunch no longer counts in the town's suspicion
  const vote = await kv.hGet(`d:${key}:vote`, who.userId);
  if (vote) {
    await kv.hIncrBy(`d:${key}:sus`, vote, -1);
    await kv.hSet(`d:${key}:vote`, { [who.userId]: '' });
  }
  for (const k of ['res', 'dist', 'players', 'solved', 'lb', 'sus', 'vote']) await kv.expire(`d:${key}:${k}`, KEEP);

  const u = await readUser(kv, who.userId);
  const today = dayKey(deps.now());
  const upd: Record<string, string> = { name: who.name };
  let streak = u.streak;
  if (solved) upd.solves = String(u.solves + 1);
  if (key === today) {
    if (solved && u.last !== today) {
      streak = u.last === addDays(today, -1) ? u.streak + 1 : 1;
      Object.assign(upd, { streak: String(streak), last: today, best: String(Math.max(u.best, streak)) });
    } else if (!solved) {
      streak = 0;
      upd.streak = '0';
    }
  }
  await kv.hSet(`u:${who.userId}`, upd);
  const badge = badgeFor(Math.max(u.best, streak));
  try {
    await deps.setFlair(who.name, `${badge ? `${badge.icon} ${badge.name}` : '🔎 Detective'}${streak > 1 ? ` · ${streak}-night streak` : ''}`);
  } catch (e) {
    console.error('flair failed', e);
  }
  try {
    await deps.broadcast(channelFor(key), { type: 'solved', players, solved: solvedCount, suspicion: num(await kv.hGetAll(`d:${key}:sus`)) });
  } catch (e) {
    console.error('broadcast failed', e);
  }
  void c;
}

/** Your current hunch. Counts in the town's suspicion meter until you accuse. */
export async function vote(deps: Deps, key: string, suspect: unknown): Promise<Record<string, number>> {
  const who = await deps.ident();
  if (!who) throw new GameError(401, 'Log in to share your hunch.');
  if (!isPerson(suspect)) throw new GameError(400, 'Unknown suspect.');
  const kv = deps.kv;
  const c = await getCase(kv, key);
  if (!c.suspects.some((s) => s.id === suspect)) throw new GameError(400, 'That person isn’t a suspect today.');
  if (await kv.hGet(`d:${key}:res`, who.userId)) throw new GameError(400, 'Your case is closed; hunches are for detectives still investigating.');
  const prev = await kv.hGet(`d:${key}:vote`, who.userId);
  if (prev === suspect) return num(await kv.hGetAll(`d:${key}:sus`));
  if (prev) await kv.hIncrBy(`d:${key}:sus`, prev, -1);
  await kv.hIncrBy(`d:${key}:sus`, suspect, 1);
  await kv.hSet(`d:${key}:vote`, { [who.userId]: suspect });
  for (const k of ['sus', 'vote']) await kv.expire(`d:${key}:${k}`, KEEP);
  const sus = num(await kv.hGetAll(`d:${key}:sus`));
  try {
    await deps.broadcast(channelFor(key), { type: 'vote', suspicion: sus });
  } catch {
    /* live updates are optional */
  }
  return sus;
}

/** Finding today's hidden collectible (checked against the real spot). */
export async function collect(deps: Deps, key: string, place: unknown, spot: unknown): Promise<string> {
  const who = await deps.ident();
  if (!who) throw new GameError(401, 'Log in to keep what you find.');
  const kv = deps.kv;
  const c = await getCase(kv, key);
  if (place !== c.collectible.place || spot !== c.collectible.spot) throw new GameError(400, 'Nothing hidden there.');
  const first = await kv.hIncrBy(`d:${key}:found`, who.userId, 1);
  await kv.expire(`d:${key}:found`, KEEP);
  if (first === 1) await kv.hIncrBy(`u:${who.userId}:items`, c.collectible.id, 1);
  return COLLECTIBLES.find((x) => x.id === c.collectible.id)!.name;
}

/** Share your private witness tip with the town (once a day). */
export async function shareTip(deps: Deps, key: string, post: (text: string) => Promise<void>): Promise<void> {
  const who = await deps.ident();
  if (!who) throw new GameError(401, 'Log in to share your tip.');
  const kv = deps.kv;
  const c = await getCase(kv, key);
  const n = await kv.hIncrBy(`d:${key}:tipby`, who.userId, 1);
  await kv.expire(`d:${key}:tipby`, KEEP);
  if (n > 1) throw new GameError(400, 'You already shared your tip today.');
  const text = tipFor(c, who.userId).text;
  await post(`🕵️ **Witness tip for Case #${c.num}:** ${text}\n\n*Every detective gets a different tip. Share yours and help the town crack the case!*`);
  await kv.zAdd(`d:${key}:tips`, who.name, deps.now().getTime());
  await kv.hSet(`d:${key}:tiptext`, { [who.name]: text });
  for (const k of ['tips', 'tiptext']) await kv.expire(`d:${key}:${k}`, KEEP);
  try {
    await deps.broadcast(channelFor(key), { type: 'tip', tip: { name: who.name, text } });
  } catch {
    /* optional */
  }
}

export function resultText(st: StateResponse): string {
  const r = st.me.result!;
  const marks = st.me.accusations.map((a) => (a.rightWho && a.rightPlace ? '🎯' : a.rightWho || a.rightPlace ? '🟨' : '❌')).join('');
  const head = `🎄 Christmas After Dark · Case #${st.case.num}: ${st.case.stolen.title}`;
  const line = r.solved ? `Solved ${r.wrong + 1}/${MAX_ACCUSATIONS} ${marks} · ${r.score} pts${r.found ? ' · found the hidden collectible' : ''}` : `Case unsolved ${marks}`;
  return `${head}\n\n${line}${st.me.streak > 1 ? ` · 🔥 ${st.me.streak}` : ''}${st.me.badge ? ` · ${st.me.badge}` : ''}\n\n*No spoilers: the culprit stays secret!*`;
}

export const explain = (c: CaseFile) => `It was ${personName(c.culprit)}, and ${c.stolen.thing} was hidden at ${placeRef(c.hidden)}.`;
