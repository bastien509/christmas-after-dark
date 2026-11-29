import type { AccuseRequest, AccuseResponse, SimpleResponse, StateResponse } from '../../shared/api';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}${location.search.includes('mock') ? location.search : ''}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({ ok: false, message: 'No connection.' }))) as T & { message?: string };
  if (!res.ok) throw new Error(data.message ?? `Error ${res.status}`);
  return data;
}

export const api = {
  state: () => call<StateResponse>('state'),
  accuse: (b: AccuseRequest) => call<AccuseResponse>('accuse', b),
  vote: (who: string) => call<{ ok: boolean; suspicion: Record<string, number> }>('vote', { who }),
  collect: (place: string, spot: number) => call<SimpleResponse>('collect', { place, spot }),
  tip: () => call<SimpleResponse>('tip', {}),
  share: () => call<SimpleResponse>('share', {}),
  subscribe: () => call<SimpleResponse>('subscribe', {}),
};
