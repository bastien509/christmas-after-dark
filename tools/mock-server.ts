// Local test server. NOT deployed. Runs the real game API on memory storage with a fake identity
// and simulated players, so the UI can be tested without Reddit.
//   http://localhost:8789/splash.html?mock&day=2026-12-05&user=alice   (&anon=1, &fake=0)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { Hono } from 'hono';
import { makeApi } from '../src/server/routes/api';
import { memoryKv } from '../src/server/core/store';
import { accuse, getCase, shareTip, vote, type Deps } from '../src/server/core/game';
import { PLACES, rng, tipFor } from '../src/shared/case';

const kv = memoryKv();
let req = new URL('http://x/');
const now = () => (req.searchParams.get('day') ? new Date(`${req.searchParams.get('day')}T15:00:00Z`) : new Date());
const user = () => req.searchParams.get('user') ?? 'you';
const deps: Deps = {
  kv,
  now,
  ident: async () => (req.searchParams.get('anon') ? null : { userId: `t2_${user()}`, name: user() }),
  broadcast: async () => {},
  setFlair: async (n, t) => console.log(`[flair] ${n}: ${t}`),
};
const app = new Hono();
app.route('/api', makeApi(deps, { postKey: () => req.searchParams.get('day') ?? undefined, comment: async (t) => console.log(`[comment as ${user()}]\n${t}`), subscribe: async () => console.log('[subscribe]') }));

const NAMES = ['FrostyFern', 'mittens_mo', 'carolsinger', 'pinecone_pat', 'snowdayhero', 'tinsel_tom', 'gingersnap', 'northwind', 'cocoa_cat', 'sleighbelle', 'icicle_ivy', 'yule_log', 'wintermint', 'flurry', 'holly_jolly', 'starlit_sam', 'quietsnow', 'paperstar', 'eggnoggin', 'merrymaker', 'krampus_fan', 'snowangel', 'fireside', 'glimmer', 'polarbearly', 'nutcracker', 'jinglejoe', 'blizzardbee'];
const seeded = new Set<string>();
async function seed(key: string, n: number) {
  if (seeded.has(key)) return;
  seeded.add(key);
  const keep = req;
  const c = await getCase(kv, key);
  const r = rng(99);
  for (let i = 0; i < n; i++) {
    req = new URL(`http://x/?user=${NAMES[i % NAMES.length]}${i >= NAMES.length ? i : ''}&day=${key}`);
    const sus = c.suspects[Math.floor(r() * c.suspects.length)]!.id;
    await vote(deps, key, sus).catch(() => {});
    if (i % 4 === 0) await shareTip(deps, key, async () => {}).catch(() => {});
    if (i % 3 === 2) continue; // still investigating
    const tries = 1 + Math.floor(r() * 3);
    for (let k = 0; k < tries; k++) {
      const last = k === tries - 1 && r() < 0.7;
      const who = last ? c.culprit : sus;
      const place = last ? c.hidden : PLACES[Math.floor(r() * 5)]!.id;
      const res = await accuse(deps, key, { who, place, seconds: 60 + Math.floor(r() * 400) }).catch(() => null);
      if (!res || res.done) break;
    }
  }
  void tipFor;
  req = keep;
}

const ROOT = normalize(join(import.meta.dirname, '..', 'dist', 'client'));
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.map': 'application/json', '.png': 'image/png' };
createServer(async (inReq, res) => {
  const url = new URL(inReq.url ?? '/', 'http://localhost:8789');
  if (url.pathname.startsWith('/api/')) {
    req = url;
    const fake = Number(url.searchParams.get('fake') ?? 28);
    if (fake > 0) await seed(url.searchParams.get('day') ?? new Date().toISOString().slice(0, 10), fake);
    req = url;
    const chunks: Buffer[] = [];
    for await (const c of inReq) chunks.push(c as Buffer);
    const r = await app.fetch(new Request(`http://localhost${url.pathname}`, { method: inReq.method, headers: { 'content-type': 'application/json' }, body: inReq.method === 'POST' ? Buffer.concat(chunks) : null }));
    res.writeHead(r.status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  const path = normalize(join(ROOT, url.pathname === '/' ? 'splash.html' : decodeURIComponent(url.pathname)));
  if (!path.startsWith(ROOT)) return void res.writeHead(403).end();
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(8789, () => console.log('afterdark mock http://localhost:8789/splash.html?mock'));
