import './index.css';

import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { COLLECTIBLES, MAX_ACCUSATIONS, PEOPLE, PLACES, personName, placeName, placeRef, type PersonId, type PlaceId } from '../shared/case';
import type { LiveMessage, StateResponse } from '../shared/api';
import { HOTSPOTS, SceneArt } from './art/Scenes';
import { BOOT_ICON, COAT, Portrait } from './art/Portrait';
import { api } from './lib/api';
import { askLogin, live, store, toast } from './lib/platform';
import { sound } from './lib/sound';
import { Toasts } from './components/Toasts';
import { Reveal } from './components/Reveal';

type View = 'loading' | 'error' | 'brief' | 'scene' | 'reveal';
type Tab = 'clues' | 'suspects' | 'board' | 'accuse';
const PLACE_ICON: Record<PlaceId, string> = { square: '🎄', toys: '🧸', station: '🚂', bridge: '🌉', workshop: '🛠️' };

function Snowfall() {
  const flakes = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ left: (i * 37) % 100, size: 2 + (i % 4), dur: 7 + (i % 6) * 1.6, delay: -((i * 1.3) % 9) })), []);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {flakes.map((f, i) => (
        <span key={i} className="flake-fall" style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: 0.8, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }} />
      ))}
    </div>
  );
}

export const App = () => {
  const [data, setData] = useState<StateResponse | null>(null);
  const [view, setView] = useState<View>('loading');
  const [err, setErr] = useState('');
  const [place, setPlace] = useState<PlaceId>('square');
  const [sheet, setSheet] = useState<Tab | null>(null);
  const [card, setCard] = useState<{ kind: 'clue' | 'flavour' | 'item' | 'empty'; text: string; place: PlaceId } | null>(null);
  const [soundOn, setSoundOn] = useState(sound.enabled);
  const [pickWho, setPickWho] = useState<PersonId | null>(null);
  const [pickPlace, setPickPlace] = useState<PlaceId | null>(null);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<string[]>([]);
  const [crossed, setCrossed] = useState<string[]>([]);

  const key = data?.case.key ?? '';
  useEffect(() => {
    api.state().then(
      (d) => {
        setData(d);
        setFound(JSON.parse(store.get(`found:${d.case.key}`) ?? '[]') as string[]);
        setCrossed(JSON.parse(store.get(`crossed:${d.case.key}`) ?? '[]') as string[]);
        if (!store.get(`start:${d.case.key}`)) store.set(`start:${d.case.key}`, String(Date.now()));
        setView(d.me.result ? 'reveal' : store.get(`briefed:${d.case.key}`) ? 'scene' : 'brief');
      },
      (e: unknown) => {
        setErr(e instanceof Error ? e.message : 'The case file is lost in the snow.');
        setView('error');
      }
    );
  }, []);

  useEffect(() => {
    if (!data) return;
    let stop = () => {};
    void live(data.channel, (m: LiveMessage) => {
      setData((d) => {
        if (!d) return d;
        const stats = { ...d.stats };
        if (m.suspicion) stats.suspicion = Object.fromEntries(Object.entries(m.suspicion).filter(([, v]) => v > 0));
        if (m.players) stats.players = Math.max(stats.players, m.players);
        if (m.solved) stats.solved = Math.max(stats.solved, m.solved);
        if (m.tip && !stats.board.some((t) => t.name === m.tip!.name)) stats.board = [m.tip, ...stats.board].slice(0, 12);
        return { ...d, stats };
      });
    }).then((fn) => (stop = fn));
    return () => stop();
  }, [data?.channel]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data || view === 'loading' || view === 'error') {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="title-font text-3xl">{view === 'error' ? err : 'Opening the case file…'}</p>
        {view === 'error' && (
          <button className="btn btn-gold" onClick={() => location.reload()}>
            Try again
          </button>
        )}
      </div>
    );
  }

  const c = data.case;
  const clueAt = (p: PlaceId, spot: number) => c.clues.find((x) => x.place === p && x.spot === spot);
  const foundClues = c.clues.filter((x) => found.includes(`${x.place}:${x.spot}`));
  const left = MAX_ACCUSATIONS - data.me.accusations.length;
  const closed = !!data.me.result;
  const saveFound = (f: string[]) => {
    setFound(f);
    store.set(`found:${key}`, JSON.stringify(f));
  };
  const toggleCross = (id: string) => {
    const n = crossed.includes(id) ? crossed.filter((x) => x !== id) : [...crossed, id];
    setCrossed(n);
    store.set(`crossed:${key}`, JSON.stringify(n));
  };

  const inspect = async (spot: number) => {
    const k = `${place}:${spot}`;
    const clue = clueAt(place, spot);
    const isItem = c.collectible.place === place && c.collectible.spot === spot;
    if (!found.includes(k)) saveFound([...found, k]);
    if (clue) {
      sound.clue();
      setCard({ kind: 'clue', text: clue.text, place });
    } else if (isItem) {
      sound.bells();
      const item = COLLECTIBLES.find((x) => x.id === c.collectible.id)!;
      setCard({ kind: 'item', text: `${item.icon} You found ${item.name.startsWith('Santa') ? '' : 'the '}${item.name}! It joins your Christmas collection.`, place });
      if (data.me.loggedIn && !data.me.found) {
        try {
          await api.collect(place, spot);
          setData({ ...data, me: { ...data.me, found: true, collection: { ...data.me.collection, [item.id]: (data.me.collection[item.id] ?? 0) + 1 } } });
        } catch {
          /* already counted */
        }
      }
    } else {
      sound.steps();
      const f = c.flavour.find((x) => x.place === place && x.spot === spot);
      setCard({ kind: 'flavour', text: f?.text ?? 'Only snow here.', place });
    }
  };

  const go = (p: PlaceId) => {
    setPlace(p);
    setCard(null);
    sound.steps();
  };

  const vote = async (who: PersonId) => {
    if (!data.me.loggedIn) return askLogin();
    try {
      const r = await api.vote(who);
      setData({ ...data, me: { ...data.me, vote: who }, stats: { ...data.stats, suspicion: Object.fromEntries(Object.entries(r.suspicion).filter(([, v]) => v > 0)) } });
      toast(`Your hunch: ${personName(who)}. It shows on the town’s suspicion meter.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save your hunch.');
    }
  };

  const accuse = async () => {
    if (!pickWho || !pickPlace) return toast('Choose a suspect and a hiding place.');
    if (!data.me.loggedIn) return askLogin();
    setBusy(true);
    try {
      const started = Number(store.get(`start:${key}`) ?? Date.now());
      const r = await api.accuse({ who: pickWho, place: pickPlace, seconds: (Date.now() - started) / 1000 });
      setData(r.state);
      const a = r.accusation;
      if (a.rightWho && a.rightPlace) {
        sound.solve();
        setSheet(null);
        setView('reveal');
      } else if (r.done) {
        sound.wrong();
        setSheet(null);
        setView('reveal');
      } else {
        sound.wrong();
        toast(
          a.rightWho
            ? `${personName(a.who)} is the right person, but ${c.stolen.thing} isn’t at ${placeRef(a.place)}.`
            : a.rightPlace
              ? `Right place! But ${personName(a.who)} didn’t do it.`
              : `Wrong on both counts. ${MAX_ACCUSATIONS - r.state.me.accusations.length} accusations left.`
        );
        setPickWho(null);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not make the accusation.');
    } finally {
      setBusy(false);
    }
  };

  const shareTip = async () => {
    if (!data.me.loggedIn) return askLogin();
    try {
      toast((await api.tip()).message);
      setData(await api.state());
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not share your tip.');
    }
  };

  // ------------------------------------------------------------ brief
  if (view === 'brief') {
    return (
      <div className="h-full relative overflow-hidden">
        <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
          <SceneArt place="square" id="brief" starMissing={c.stolen.id === 'star'} />
        </svg>
        <Snowfall />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(5,10,25,.2), rgba(5,10,25,.92) 62%)' }} />
        <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col gap-3 fade-in">
          <p className="text-xs font-extrabold tracking-widest" style={{ color: 'var(--gold-2)' }}>
            CASE #{c.num} · {data.dayLabel.toUpperCase()}
          </p>
          <h1 className="title-font text-[40px] leading-none">{c.stolen.title}</h1>
          <p className="text-sm leading-relaxed">
            Last night at midnight, <b>{c.stolen.thing}</b> vanished from {c.stolen.from}. Five townsfolk were out in the snow. One of them took it, and hid it somewhere in town.
          </p>
          <div className="flex justify-between">
            {c.suspects.map((s) => (
              <div key={s.id} className="flex flex-col items-center">
                <Portrait s={s} size={56} />
                <span className="text-[10px] font-bold mt-1">{personName(s.id)}</span>
              </div>
            ))}
          </div>
          <p className="text-xs muted">Search 5 places for clues. Every detective also gets a private witness tip. You have 3 accusations.</p>
          <button
            className="btn btn-gold text-lg"
            onClick={() => {
              store.set(`briefed:${key}`, '1');
              setView('scene');
              sound.steps();
            }}
            autoFocus
          >
            🔎 Start investigating
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------ reveal
  if (view === 'reveal' && data.reveal) {
    return <Reveal data={data} onBack={() => setView('scene')} onRefresh={async () => setData(await api.state())} />;
  }

  // ------------------------------------------------------------ explore
  const spots = HOTSPOTS[place];
  const sus = data.stats.suspicion;
  const susTotal = Object.values(sus).reduce((a, b) => a + b, 0);
  return (
    <div className="h-full relative overflow-hidden flex flex-col mx-auto w-full" style={{ maxWidth: 'max(360px, calc((100dvh - 130px) * 0.85))' }}>
      {/* The scene fills the space above the bottom bar, so no hotspot can ever sit under the bar on any screen shape. */}
      <div className="relative flex-1 min-h-0">
      <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full" role="img" aria-label={placeName(place)}>
        <SceneArt place={place} id={place} starMissing={place === 'square' && c.stolen.id === 'star'} />
        {spots.map((s, i) => {
          const seen = found.includes(`${place}:${i}`);
          return (
            <g key={i} onClick={() => void inspect(i)} style={{ cursor: 'pointer' }} role="button" aria-label={`Inspect: ${s.label}`}>
              <circle cx={s.x} cy={s.y} r="26" fill="transparent" />
              <circle cx={s.x} cy={s.y} r="16" fill={seen ? 'rgba(255,255,255,.16)' : 'rgba(245,197,24,.22)'} stroke={seen ? 'rgba(255,255,255,.5)' : '#ffdf6b'} strokeWidth="2.5" className={seen ? undefined : 'spot'} />
              <text x={s.x} y={s.y + 5} textAnchor="middle" fontSize="15" fill="#fff">
                {seen ? '✓' : '🔍'}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-8 pointer-events-none" style={{ background: 'linear-gradient(0deg, rgba(5,10,25,.95), rgba(5,10,25,0))' }} />

      {/* top bar */}
      <div className="absolute top-0 inset-x-0 p-3 flex items-start gap-2" style={{ background: 'linear-gradient(180deg, rgba(5,10,25,.85), transparent)' }}>
        <div className="flex-1 min-w-0">
          <p className="title-font text-[26px] leading-none">{placeName(place)}</p>
          <p className="text-[11px] font-bold muted mt-1 truncate">
            Case #{c.num} · {c.stolen.title}
          </p>
        </div>
        <button className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={() => setSoundOn(sound.toggle())} aria-label={soundOn ? 'Sound off' : 'Sound on'}>
          {soundOn ? '🔔' : '🔕'}
        </button>
        <button className="btn btn-gold !min-h-9 !px-3 text-sm" onClick={() => setSheet(closed ? 'board' : 'clues')} aria-label={`Case file: ${foundClues.length} of ${c.clues.length} clues`}>
          <span key={foundClues.length} className={foundClues.length ? 'pop-in inline-block' : 'inline-block'}>
            📁 {foundClues.length}/{c.clues.length}
          </span>
        </button>
      </div>

      {/* clue card */}
      {card && (
        <div className="absolute inset-x-3 bottom-3 glass p-4 pop-in z-10" role="status">
          <p className="text-[11px] font-extrabold tracking-widest mb-1" style={{ color: card.kind === 'clue' ? 'var(--gold-2)' : card.kind === 'item' ? '#9bff9b' : 'var(--ink-soft)' }}>
            {card.kind === 'clue' ? '📜 CLUE · ADDED TO YOUR CASE FILE' : card.kind === 'item' ? '✨ CHRISTMAS COLLECTIBLE' : '❄️ NOTHING SUSPICIOUS'}
          </p>
          <p className="text-[15px] leading-snug">{card.text}</p>
          <button className="text-xs font-bold muted mt-2" onClick={() => setCard(null)}>
            Close
          </button>
        </div>
      )}

      {!closed && !card && foundClues.length === c.clues.length && (
        <button className="absolute inset-x-3 bottom-3 glass p-3 pop-in text-left z-10" style={{ borderColor: 'var(--gold)' }} onClick={() => setSheet('accuse')}>
          <p className="text-sm font-extrabold" style={{ color: 'var(--gold-2)' }}>
            🔎 All {c.clues.length} clues found!
          </p>
          <p className="text-xs muted">Rule out the suspects who don’t fit, then make your accusation.</p>
        </button>
      )}

      </div>
      <Snowfall />

      {/* bottom: places + actions */}
      <div className="relative p-3 pt-1 flex flex-col gap-2" style={{ background: 'rgba(5,10,25,.95)' }}>
        <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Places">
          {PLACES.map((p) => {
            const done = [0, 1, 2].filter((i) => found.includes(`${p.id}:${i}`)).length;
            return (
              <button
                key={p.id}
                role="tab"
                aria-selected={place === p.id}
                onClick={() => go(p.id)}
                className="rounded-xl py-1.5 flex flex-col items-center text-[10px] font-bold"
                style={{ background: place === p.id ? 'rgba(245,197,24,.2)' : 'rgba(255,255,255,.07)', border: `1.5px solid ${place === p.id ? 'var(--gold)' : 'var(--glass-line)'}` }}
              >
                <span className="text-lg leading-none">{PLACE_ICON[p.id]}</span>
                <span className="truncate w-full text-center px-0.5">{p.name.replace('Christmas ', '').replace('Santa’s ', '')}</span>
                <span className="flex gap-0.5 mt-0.5">
                  {[0, 1, 2].map((i) => (
                    <i key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: i < done ? 'var(--gold)' : 'rgba(255,255,255,.2)' }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={() => setSheet('suspects')}>
            🕵️ Suspects
          </button>
          {closed ? (
            <button className="btn btn-gold flex-1" onClick={() => setView('reveal')}>
              See the solution
            </button>
          ) : (
            <button className="btn btn-red flex-1" onClick={() => setSheet('accuse')}>
              ⚖️ Accuse ({left})
            </button>
          )}
        </div>
      </div>

      {/* case file sheet */}
      {sheet && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end" style={{ background: 'rgba(5,10,25,.55)' }} onClick={() => setSheet(null)}>
          <div className="glass mx-2 mb-2 p-3 fade-in flex flex-col" style={{ maxHeight: '84%' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-1 mb-3" role="tablist">
              {(['clues', 'suspects', 'board', 'accuse'] as Tab[]).map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={sheet === t}
                  onClick={() => {
                    setSheet(t);
                    sound.page();
                  }}
                  className="flex-1 rounded-xl py-2 text-xs font-extrabold"
                  style={{ background: sheet === t ? 'rgba(245,197,24,.2)' : 'rgba(255,255,255,.06)', color: sheet === t ? 'var(--gold-2)' : 'var(--snow)' }}
                >
                  {{ clues: `📜 Clues ${foundClues.length}/${c.clues.length}`, suspects: '🕵️ Suspects', board: '📌 Board', accuse: `⚖️ Accuse` }[t]}
                </button>
              ))}
            </div>
            <div className="scroll flex-1 min-h-0 flex flex-col gap-2 pr-1">
              {sheet === 'clues' &&
                (foundClues.length === 0 ? (
                  <p className="text-sm muted p-2">No clues yet. Tap the glowing 🔍 spots in each place.</p>
                ) : (
                  PLACES.filter((p) => foundClues.some((x) => x.place === p.id)).map((p) => (
                    <div key={p.id}>
                      <p className="text-[11px] font-extrabold tracking-widest muted mb-1">
                        {PLACE_ICON[p.id]} {p.name.toUpperCase()}
                      </p>
                      {foundClues
                        .filter((x) => x.place === p.id)
                        .map((x) => (
                          <p key={x.spot} className="text-sm leading-snug rounded-xl p-2.5 mb-1.5" style={{ background: 'rgba(255,255,255,.06)' }}>
                            {x.text}
                          </p>
                        ))}
                    </div>
                  ))
                ))}

              {sheet === 'suspects' && (
                <>
                  <p className="text-xs muted">Tap a card to rule someone out. Your hunch shows on the town’s suspicion meter.</p>
                  {c.suspects.map((s) => {
                    const out = crossed.includes(s.id);
                    const n = sus[s.id] ?? 0;
                    const job = PEOPLE.find((p) => p.id === s.id)!.job;
                    return (
                      <div key={s.id} className="rounded-2xl p-2.5 flex gap-3 items-center" style={{ background: 'rgba(255,255,255,.06)', border: data.me.vote === s.id ? '1.5px solid var(--gold)' : '1.5px solid transparent' }}>
                        <button onClick={() => toggleCross(s.id)} aria-pressed={out} aria-label={`${out ? 'Bring back' : 'Rule out'} ${personName(s.id)}`} className="relative">
                          <Portrait s={s} size={64} dim={out} />
                          {out && <span className="absolute inset-0 flex items-center justify-center text-4xl" style={{ color: '#ff6b81' }}>✗</span>}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="font-extrabold">
                            {personName(s.id)} <span className="text-xs muted font-bold">{job}</span>
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className="chip">
                              <i className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: COAT[s.coat] }} /> {s.coat} coat
                            </span>
                            <span className="chip">
                              {BOOT_ICON[s.boots]} {s.boots} boots
                            </span>
                            <span className="chip">{s.hat}</span>
                            <span className="chip">{s.height}</span>
                          </div>
                          {!closed && (
                            <div className="flex items-center gap-2 mt-1.5">
                              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,.1)' }}>
                                <div className="h-full" style={{ width: `${susTotal ? (n / susTotal) * 100 : 0}%`, background: 'var(--cranberry)' }} />
                              </div>
                              <span className="text-[10px] font-bold muted w-16">{susTotal ? `${Math.round((n / susTotal) * 100)}% suspect` : 'no hunches'}</span>
                              <button className="chip" onClick={() => void vote(s.id)} disabled={data.me.vote === s.id}>
                                {data.me.vote === s.id ? '★ my hunch' : 'hunch'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {sheet === 'board' && (
                <>
                  <div className="rounded-2xl p-3" style={{ background: 'rgba(245,197,24,.12)', border: '1.5px solid var(--gold)' }}>
                    <p className="text-[11px] font-extrabold tracking-widest" style={{ color: 'var(--gold-2)' }}>
                      🤫 YOUR PRIVATE WITNESS TIP
                    </p>
                    <p className="text-sm leading-snug mt-1">{data.tip}</p>
                    <p className="text-[11px] muted mt-1">Every detective gets a different tip. Share yours to help the town.</p>
                    <button className="btn btn-gold w-full mt-2 !min-h-10 text-sm" onClick={() => void shareTip()} disabled={data.me.tipShared}>
                      {data.me.tipShared ? 'Shared on the board ✓' : '📌 Share my tip on the Investigation Board'}
                    </button>
                  </div>
                  <p className="text-[11px] font-extrabold tracking-widest muted mt-1">📌 INVESTIGATION BOARD · TIPS FROM THE TOWN</p>
                  {data.stats.board.length === 0 ? (
                    <p className="text-sm muted">No tips shared yet tonight. Be the first!</p>
                  ) : (
                    data.stats.board.map((t) => (
                      <div key={t.name} className="rounded-xl p-2.5" style={{ background: 'rgba(255,255,255,.06)' }}>
                        <p className="text-[11px] font-bold muted">u/{t.name}</p>
                        <p className="text-sm leading-snug">{t.text}</p>
                      </div>
                    ))
                  )}
                </>
              )}

              {sheet === 'accuse' &&
                (closed ? (
                  <p className="text-sm p-2">This case is closed.</p>
                ) : (
                  <>
                    <p className="text-sm">Who did it, and where is {c.stolen.thing} hidden?</p>
                    <div className="flex justify-between">
                      {c.suspects.map((s) => (
                        <button key={s.id} className="flex flex-col items-center rounded-xl p-1" style={{ outline: pickWho === s.id ? '2.5px solid var(--gold)' : 'none' }} onClick={() => setPickWho(s.id)} aria-pressed={pickWho === s.id}>
                          <Portrait s={s} size={54} dim={crossed.includes(s.id) && pickWho !== s.id} />
                          <span className="text-[10px] font-bold mt-0.5">{personName(s.id)}</span>
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {PLACES.map((p) => (
                        <button key={p.id} onClick={() => setPickPlace(p.id)} aria-pressed={pickPlace === p.id} className="rounded-xl py-2 flex flex-col items-center text-[10px] font-bold" style={{ background: pickPlace === p.id ? 'rgba(245,197,24,.2)' : 'rgba(255,255,255,.07)', border: `1.5px solid ${pickPlace === p.id ? 'var(--gold)' : 'var(--glass-line)'}` }}>
                          <span className="text-lg">{PLACE_ICON[p.id]}</span>
                          {p.name.replace('Christmas ', '').replace('Santa’s ', '')}
                        </button>
                      ))}
                    </div>
                    <button className="btn btn-red text-lg" onClick={() => void accuse()} disabled={busy || !pickWho || !pickPlace}>
                      ⚖️ {pickWho && pickPlace ? `${personName(pickWho)}, at ${placeName(pickPlace)}!` : 'Make your accusation'}
                    </button>
                    <p className="text-xs muted text-center">
                      {left} of {MAX_ACCUSATIONS} accusations left. Fewer accusations = more points.
                    </p>
                    {data.me.accusations.map((a, i) => (
                      <p key={i} className="text-xs rounded-lg p-2" style={{ background: 'rgba(255,255,255,.05)' }}>
                        {a.rightWho ? '✅' : '❌'} {personName(a.who)} · {a.rightPlace ? '✅' : '❌'} {placeName(a.place)}
                      </p>
                    ))}
                  </>
                ))}
            </div>
            <button className="btn btn-ghost mt-2 !min-h-10" onClick={() => setSheet(null)}>
              Back to the town
            </button>
          </div>
        </div>
      )}
      <Toasts />
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
