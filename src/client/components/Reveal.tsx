import { useEffect, useState } from 'react';
import { BADGES, COLLECTIBLES, MAX_ACCUSATIONS, personName, placeRef, type PlaceId } from '../../shared/case';
import type { StateResponse } from '../../shared/api';
import { Portrait } from '../art/Portrait';
import { SceneArt } from '../art/Scenes';
import { api } from '../lib/api';
import { askLogin, toast } from '../lib/platform';

function useCountdown(): string {
  const calc = () => {
    const now = new Date();
    const s = Math.max(0, Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime()) / 1000));
    return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export function Reveal({ data, onBack, onRefresh }: { data: StateResponse; onBack: () => void; onRefresh: () => Promise<void> }) {
  const rv = data.reveal!;
  const r = data.me.result;
  const c = data.case;
  const culprit = c.suspects.find((s) => s.id === rv.culprit)!;
  const [stage, setStage] = useState(0);
  const [shared, setShared] = useState(false);
  const countdown = useCountdown();
  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 900);
    const t2 = setTimeout(() => setStage(2), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  const share = async () => {
    if (!data.me.loggedIn) return askLogin();
    try {
      toast((await api.share()).message);
      setShared(true);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not share.');
    }
  };
  const solvedPct = data.stats.players ? Math.round((data.stats.solved / data.stats.players) * 100) : 0;

  return (
    <div className="h-full relative overflow-hidden">
      <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
        <SceneArt place={rv.hidden as PlaceId} id="reveal" />
      </svg>
      <div className="absolute inset-0 spotlight" />
      <div className="absolute inset-0 scroll">
        <div className="max-w-[440px] mx-auto px-4 pt-6 pb-8 flex flex-col items-center gap-4">
          <p className="text-xs font-extrabold tracking-widest" style={{ color: 'var(--gold-2)' }}>
            CASE #{c.num} · {r?.solved ? 'SOLVED' : 'THE TRUTH'}
          </p>
          <div className="pop-in" style={{ filter: 'drop-shadow(0 0 28px rgba(255,223,107,.55))' }}>
            <Portrait s={culprit} size={150} />
          </div>
          <h1 className="title-font text-[42px] leading-none text-center fade-in">It was {personName(rv.culprit)}!</h1>
          {stage >= 1 && (
            <p className="text-center fade-in">
              {c.stolen.thing.charAt(0).toUpperCase() + c.stolen.thing.slice(1)} was hidden at <b style={{ color: 'var(--gold-2)' }}>{placeRef(rv.hidden as PlaceId)}</b>.
            </p>
          )}
          {stage >= 2 && (
            <div className="w-full flex flex-col gap-3 fade-in">
              <div className="glass p-4 text-center">
                {r ? (
                  <>
                    <p className="title-font text-[34px] leading-none">{r.solved ? `${r.score} points` : 'Case unsolved'}</p>
                    <p className="text-sm muted mt-1">
                      {r.solved ? `Cracked with ${r.wrong + 1} of ${MAX_ACCUSATIONS} accusations` : 'The thief slipped away this time.'}
                      {r.found ? ' · +100 for the hidden collectible' : ''}
                    </p>
                    <p className="text-lg mt-2" aria-label="Your accusations">
                      {data.me.accusations.map((a) => (a.rightWho && a.rightPlace ? '🎯' : a.rightWho || a.rightPlace ? '🟨' : '❌')).join(' ')}
                    </p>
                    <div className="flex justify-center gap-1.5 mt-2 flex-wrap">
                      {data.stats.rank && <span className="chip">🏆 #{data.stats.rank} tonight</span>}
                      <span className="chip">🔥 {data.me.streak}-night streak</span>
                      {data.me.badge && <span className="chip">{data.me.badge}</span>}
                    </div>
                  </>
                ) : (
                  <p className="text-sm">Log in to keep your score and streak.</p>
                )}
                <p className="text-xs muted mt-2">
                  {data.stats.players} detective{data.stats.players === 1 ? '' : 's'} closed this case · {solvedPct}% cracked it
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button className="btn btn-red" onClick={() => void share()} disabled={shared || !r}>
                  {shared ? 'Shared ✓' : '💬 Share my result (no spoilers)'}
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={async () => {
                    try {
                      toast((await api.subscribe()).message);
                    } catch (e) {
                      toast(e instanceof Error ? e.message : 'Could not join.');
                    }
                  }}
                >
                  🔔 Join for tomorrow night’s case
                </button>
              </div>

              <div className="glass p-4">
                <p className="text-[11px] font-extrabold tracking-widest muted mb-2">🔎 HOW THE CASE CRACKS</p>
                {rv.keyClues.map((t, i) => (
                  <p key={i} className="text-sm leading-snug mb-1.5">
                    • {t}
                  </p>
                ))}
              </div>

              <div className="glass p-4">
                <p className="text-[11px] font-extrabold tracking-widest muted mb-2">🎁 YOUR CHRISTMAS COLLECTION</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {COLLECTIBLES.map((it) => {
                    const n = data.me.collection[it.id] ?? 0;
                    return (
                      <div key={it.id} title={it.name} className="aspect-square rounded-xl flex items-center justify-center text-xl relative" style={{ background: n ? 'rgba(245,197,24,.16)' : 'rgba(255,255,255,.04)', filter: n ? 'none' : 'grayscale(1) opacity(.35)' }}>
                        {it.icon}
                        {n > 1 && <span className="absolute bottom-0 right-1 text-[9px] font-black">×{n}</span>}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] muted mt-2">One collectible hides in town every night. Badges: {BADGES.map((b) => `${b.icon} ${b.days} nights`).join(' · ')}</p>
              </div>

              {data.stats.top.length > 0 && (
                <div className="glass p-4">
                  <p className="text-[11px] font-extrabold tracking-widest muted mb-2">🏆 TONIGHT’S BEST DETECTIVES</p>
                  {data.stats.top.map((t, i) => (
                    <p key={t.name} className="flex justify-between text-sm py-0.5">
                      <span className={t.name === data.me.name ? 'font-black' : ''}>
                        {i + 1}. u/{t.name}
                      </span>
                      <b>{t.score}</b>
                    </p>
                  ))}
                </div>
              )}

              <div className="text-center">
                <p className="text-[10px] font-extrabold tracking-widest muted">NEXT CASE IN</p>
                <p className="title-font text-[34px] leading-none">{countdown}</p>
              </div>
              <button className="btn btn-ghost" onClick={onBack}>
                Walk around the town
              </button>
              <button className="text-xs muted" onClick={() => void onRefresh()}>
                Refresh results
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
