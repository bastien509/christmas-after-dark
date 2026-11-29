import { Hono, type Context } from 'hono';
import type { AccuseRequest, SimpleResponse } from '../../shared/api';
import { accuse, buildState, collect, GameError, resolveKey, resultText, shareTip, vote, type Deps } from '../core/game';

export type Platform = {
  postKey: () => unknown;
  comment: (text: string) => Promise<void>;
  subscribe: () => Promise<void>;
};

export function makeApi(deps: Deps, platform: Platform): Hono {
  const api = new Hono();
  const key = () => resolveKey(platform.postKey(), deps.now());
  const wrap = (fn: (c: Context) => Promise<Response>) => async (c: Context) => {
    try {
      return await fn(c);
    } catch (e) {
      if (e instanceof GameError) return c.json({ ok: false, message: e.message }, e.status);
      console.error(e);
      return c.json({ ok: false, message: 'Something went wrong. Please try again.' }, 400);
    }
  };
  const body = async <T>(c: Context): Promise<Partial<T>> => ((await c.req.json().catch(() => ({}))) ?? {}) as Partial<T>;

  api.get('/state', wrap(async (c) => c.json(await buildState(deps, key(), await deps.ident()))));
  api.post('/accuse', wrap(async (c) => c.json(await accuse(deps, key(), await body<AccuseRequest>(c)))));
  api.post(
    '/vote',
    wrap(async (c) => {
      const b = await body<{ who: string }>(c);
      return c.json({ ok: true, suspicion: await vote(deps, key(), b.who) });
    })
  );
  api.post(
    '/collect',
    wrap(async (c) => {
      const b = await body<{ place: string; spot: number }>(c);
      const name = await collect(deps, key(), b.place, b.spot);
      return c.json<SimpleResponse>({ ok: true, message: `You found ${name.startsWith('Santa') ? '' : 'the '}${name}!` });
    })
  );
  api.post(
    '/tip',
    wrap(async (c) => {
      await shareTip(deps, key(), platform.comment);
      return c.json<SimpleResponse>({ ok: true, message: 'Your tip is on the Investigation Board and in the comments.' });
    })
  );
  api.post(
    '/share',
    wrap(async (c) => {
      const who = await deps.ident();
      if (!who) return c.json<SimpleResponse>({ ok: false, message: 'Log in to share.' }, 401);
      const k = key();
      const st = await buildState(deps, k, who);
      if (!st.me.result) return c.json<SimpleResponse>({ ok: false, message: 'Close the case first.' }, 400);
      const n = await deps.kv.hIncrBy(`d:${k}:shared`, who.userId, 1);
      if (n > 1) return c.json<SimpleResponse>({ ok: false, message: 'You already shared today.' }, 400);
      await platform.comment(resultText(st));
      return c.json<SimpleResponse>({ ok: true, message: 'Shared in the comments!' });
    })
  );
  api.post(
    '/subscribe',
    wrap(async (c) => {
      await platform.subscribe();
      return c.json<SimpleResponse>({ ok: true, message: 'Joined! A new case arrives every night.' });
    })
  );
  return api;
}
