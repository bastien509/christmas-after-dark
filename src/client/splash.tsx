import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { personName, type PersonId } from '../shared/case';
import type { StateResponse } from '../shared/api';
import { SceneArt } from './art/Scenes';
import { api } from './lib/api';
import { expand } from './lib/platform';

export const Splash = () => {
  const [d, setD] = useState<StateResponse | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    api.state().then(setD, () => setErr(true));
  }, []);
  const sus = d ? Object.entries(d.stats.suspicion).sort((a, b) => b[1] - a[1]) : [];
  const total = sus.reduce((a, [, n]) => a + n, 0);
  const r = d?.me.result;
  return (
    <div className="h-full relative overflow-hidden">
      <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
        <SceneArt place="square" id="splash" starMissing={d?.case.stolen.id === 'star'} />
      </svg>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(5,10,25,.75) 0%, rgba(5,10,25,.1) 34%, rgba(5,10,25,.2) 55%, rgba(5,10,25,.92) 82%)' }} />
      <div className="absolute top-0 inset-x-0 p-4 text-center">
        <p className="text-[11px] font-extrabold tracking-[.3em]" style={{ color: 'var(--gold-2)' }}>
          CHRISTMAS AFTER DARK
        </p>
        <h1 className="title-font text-[34px] leading-tight mt-1" style={{ textShadow: '0 2px 16px rgba(0,0,0,.6)' }}>
          {d ? d.case.stolen.title : err ? 'The case file is lost in the snow' : 'Opening the case…'}
        </h1>
        {d && (
          <p className="text-xs font-bold muted">
            Case #{d.case.num} · {d.dayLabel}
          </p>
        )}
      </div>
      {d && (
        <div className="absolute bottom-0 inset-x-0 p-4 flex flex-col items-center gap-2">
          {total > 0 && !r && (
            <p className="text-xs font-bold text-center">
              🕵️ The town suspects {personName(sus[0]![0] as PersonId)} ({Math.round((sus[0]![1] / total) * 100)}%)… are they right?
            </p>
          )}
          <p className="text-xs muted text-center">
            {d.stats.players > 0 ? `${d.stats.players} detectives closed the case · ${d.stats.solved} cracked it` : 'Be the first detective on the case tonight.'}
          </p>
          <button className="btn btn-gold w-full max-w-[340px] text-lg" onClick={(e) => expand(e.nativeEvent, 'game', `Case #${d.case.num}`)}>
            {r ? (r.solved ? `Solved · ${r.score} pts · See the truth` : 'See the truth') : d.me.accusations.length ? `Continue the case · ${3 - d.me.accusations.length} accusations left` : '🔎 Open the case file'}
          </button>
        </div>
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
