// Hand-drawn SVG night scenes for the five locations (viewBox 400 x 520).
// Everything is vector, so it is crisp on any phone and costs almost nothing to load.
import type { ReactNode } from 'react';
import type { PlaceId } from '../../shared/case';

export const VB = { w: 400, h: 520 };

/** Where the 3 hotspots sit in each scene (viewBox coordinates). */
export const HOTSPOTS: Record<PlaceId, { x: number; y: number; label: string }[]> = {
  square: [
    { x: 200, y: 392, label: 'Base of the great tree' },
    { x: 122, y: 412, label: 'Chestnut stall' },
    { x: 286, y: 432, label: 'Snowman' },
  ],
  toys: [
    { x: 150, y: 330, label: 'Shop window' },
    { x: 288, y: 372, label: 'Front door' },
    { x: 118, y: 462, label: 'Snowy pavement' },
  ],
  station: [
    { x: 200, y: 150, label: 'Station clock' },
    { x: 128, y: 396, label: 'Platform bench' },
    { x: 282, y: 346, label: 'Sleeping engine' },
  ],
  bridge: [
    { x: 200, y: 268, label: 'Middle of the bridge' },
    { x: 118, y: 236, label: 'Lantern post' },
    { x: 262, y: 430, label: 'Frozen river' },
  ],
  workshop: [
    { x: 200, y: 360, label: 'Workshop door' },
    { x: 124, y: 432, label: 'Pile of presents' },
    { x: 284, y: 440, label: 'Sled' },
  ],
};

function Sky({ id, hue = '#0b1733' }: { id: string; hue?: string }) {
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % 400, y: (i * 53) % 230, r: (i % 5) / 4 + 0.5, d: (i % 7) * 0.4 }));
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060d22" />
          <stop offset="0.6" stopColor={hue} />
          <stop offset="1" stopColor="#24406f" />
        </linearGradient>
        <radialGradient id={`moon-${id}`}>
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.35" stopColor="#fff3c4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`warm-${id}`}>
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="520" fill={`url(#sky-${id})`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="twinkle-star" style={{ animationDelay: `${s.d}s` }} />
      ))}
      <circle cx="330" cy="70" r="70" fill={`url(#moon-${id})`} />
      <circle cx="330" cy="70" r="20" fill="#fffbe8" />
    </>
  );
}

function Snow({ y = 440, color = '#e9f1fb' }: { y?: number; color?: string }) {
  return (
    <>
      <path d={`M0 ${y} Q 100 ${y - 18} 200 ${y - 6} T 400 ${y - 10} V 520 H 0 Z`} fill={color} />
      <path d={`M0 ${y + 24} Q 140 ${y + 8} 260 ${y + 20} T 400 ${y + 16} V 520 H 0 Z`} fill="#ffffff" opacity="0.55" />
    </>
  );
}

const Glow = ({ x, y, r = 40, id }: { x: number; y: number; r?: number; id: string }) => <circle cx={x} cy={y} r={r} fill={`url(#warm-${id})`} />;

function Lamp({ x, y, id }: { x: number; y: number; id: string }) {
  return (
    <g>
      <Glow x={x} y={y - 92} r={46} id={id} />
      <rect x={x - 3} y={y - 90} width="6" height="90" fill="#1d2640" />
      <path d={`M${x - 12} ${y - 92} h24 l-5 -18 h-14 Z`} fill="#1d2640" />
      <rect x={x - 7} y={y - 106} width="14" height="12" fill="#ffd27a" />
      <path d={`M${x - 14} ${y - 110} h28`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function House({ x, y, w, h, wall, roof, lit = true, id }: { x: number; y: number; w: number; h: number; wall: string; roof: string; lit?: boolean; id: string }) {
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill={wall} />
      <path d={`M${x - 8} ${y - h} L${x + w / 2} ${y - h - w * 0.45} L${x + w + 8} ${y - h} Z`} fill={roof} />
      <path d={`M${x - 8} ${y - h} L${x + w / 2} ${y - h - w * 0.45} L${x + w + 8} ${y - h}`} fill="none" stroke="#f4f8ff" strokeWidth="6" strokeLinejoin="round" />
      {[0, 1].map((i) => (
        <g key={i}>
          {lit && <Glow x={x + w * (0.3 + i * 0.4)} y={y - h * 0.55} r={20} id={id} />}
          <rect x={x + w * (0.3 + i * 0.4) - 9} y={y - h * 0.55 - 11} width="18" height="22" rx="2" fill={lit ? '#ffcf6b' : '#26355d'} />
          <path d={`M${x + w * (0.3 + i * 0.4)} ${y - h * 0.55 - 11} v22 M${x + w * (0.3 + i * 0.4) - 9} ${y - h * 0.55} h18`} stroke={wall} strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

function Lights({ d, n = 14, seed = 0 }: { d: [number, number][]; n?: number; seed?: number }) {
  const cols = ['#ff5a5a', '#ffd166', '#7fd3ff', '#9bff9b'];
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const seg = Math.min(d.length - 2, Math.floor(t * (d.length - 1)));
    const lt = t * (d.length - 1) - seg;
    const a = d[seg]!, b = d[seg + 1]!;
    pts.push([a[0] + (b[0] - a[0]) * lt, a[1] + (b[1] - a[1]) * lt + Math.sin(lt * Math.PI) * 8]);
  }
  return (
    <g>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#1a1f30" strokeWidth="1.5" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="3.4" fill={cols[(i + seed) % 4]} className="bulb" style={{ animationDelay: `${(i % 5) * 0.3}s` }} />
      ))}
    </g>
  );
}

function Tree({ x, y, s = 1, starMissing = false }: { x: number; y: number; s?: number; starMissing?: boolean | undefined }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-10" y="-20" width="20" height="24" fill="#5a3a1e" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M0 ${-235 + i * 52} L${-46 - i * 22} ${-140 + i * 40} L${46 + i * 22} ${-140 + i * 40} Z`} fill={['#1d6b45', '#1a6040', '#18573a', '#154d33'][i]} />
      ))}
      <Lights d={[[-40, -170], [40, -150], [-62, -110], [62, -88], [-84, -60], [84, -30]]} n={22} />
      {starMissing ? (
        <g>
          <circle cx="0" cy="-246" r="16" fill="none" stroke="#ffd166" strokeDasharray="4 5" opacity="0.8" />
          <text x="0" y="-240" textAnchor="middle" fontSize="16" fill="#ffd166">?</text>
        </g>
      ) : (
        <path d="M0 -262 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2 Z" fill="#ffd166" />
      )}
    </g>
  );
}

function Snowman({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="6" rx="34" ry="8" fill="#000" opacity="0.15" />
      <circle cx="0" cy="-20" r="30" fill="#f6fbff" />
      <circle cx="0" cy="-66" r="21" fill="#f6fbff" />
      <path d="M-3 -66 l18 4 -18 2 Z" fill="#ff8c2e" />
      <circle cx="-7" cy="-72" r="2.4" fill="#1b1b1f" />
      <circle cx="7" cy="-72" r="2.4" fill="#1b1b1f" />
      <path d="M-20 -50 h40 l-4 9 h-32 Z" fill="#d21034" />
      <rect x="-16" y="-104" width="32" height="20" fill="#1b1b1f" />
      <rect x="-22" y="-86" width="44" height="5" fill="#1b1b1f" />
    </g>
  );
}

function Stall({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-46" y="-50" width="92" height="50" fill="#6b3f1d" />
      <path d="M-56 -50 L-46 -88 H46 L56 -50 Z" fill="#d21034" />
      {[-40, -20, 0, 20, 40].map((v) => (
        <path key={v} d={`M${v - 6} -88 L${v - 10} -50 H${v} Z`} fill="#fff" opacity="0.9" />
      ))}
      <rect x="-40" y="-40" width="80" height="12" fill="#3d2210" />
      {[-28, -10, 8, 26].map((v) => (
        <circle key={v} cx={v} cy="-44" r="5" fill="#a0632f" />
      ))}
    </g>
  );
}

export function SceneArt({ place, id, starMissing }: { place: PlaceId; id: string; starMissing?: boolean | undefined }): ReactNode {
  switch (place) {
    case 'square':
      return (
        <>
          <Sky id={id} />
          <House x={0} y={372} w={90} h={120} wall="#273a66" roof="#1a2647" id={id} />
          <House x={300} y={380} w={100} h={140} wall="#2e3f6e" roof="#1a2647" id={id} />
          <Lights d={[[0, 200], [100, 230], [200, 215], [300, 232], [400, 205]]} n={24} seed={2} />
          <Snow y={400} />
          <Tree x={200} y={402} s={0.86} starMissing={starMissing} />
          <Stall x={122} y={432} />
          <Lamp x={340} y={440} id={id} />
          <Snowman x={286} y={457} />
        </>
      );
    case 'toys':
      return (
        <>
          <Sky id={id} hue="#10214a" />
          <rect x="30" y="160" width="340" height="250" fill="#8a2131" />
          <path d="M20 160 H380 L360 120 H40 Z" fill="#5c1520" />
          <rect x="120" y="128" width="160" height="26" rx="6" fill="#f5c518" />
          <text x="200" y="147" textAnchor="middle" fontSize="18" fontWeight="900" fill="#5c1520" fontFamily="Georgia, serif">
            TOYS &amp; WONDERS
          </text>
          <Glow x={150} y={300} r={110} id={id} />
          <rect x="54" y="220" width="190" height="140" rx="6" fill="#ffd98a" />
          <path d="M54 220 h190 v140 h-190 Z" fill="none" stroke="#3b0d15" strokeWidth="8" />
          {/* toys in the window */}
          <circle cx="100" cy="320" r="22" fill="#a0632f" />
          <circle cx="86" cy="300" r="8" fill="#a0632f" />
          <circle cx="114" cy="300" r="8" fill="#a0632f" />
          <path d="M150 340 q30 -50 60 0 M160 340 v-28 h40 v28" stroke="#d21034" strokeWidth="6" fill="none" />
          <rect x="196" y="262" width="20" height="40" fill="#1d4ed8" />
          <circle cx="206" cy="254" r="9" fill="#f1c7a5" />
          {/* cracked pane */}
          <path d="M226 236 l-14 18 10 6 -16 20" stroke="#3b0d15" strokeWidth="2" fill="none" />
          <rect x="262" y="270" width="60" height="140" rx="4" fill="#4d1019" />
          <circle cx="310" cy="345" r="4" fill="#f5c518" />
          <path d="M262 270 h60" stroke="#f4f8ff" strokeWidth="5" />
          <circle cx="292" cy="250" r="18" fill="#1f6b46" />
          <circle cx="292" cy="250" r="9" fill="#8a2131" />
          <Lights d={[[30, 165], [130, 180], [200, 170], [280, 182], [370, 165]]} n={20} />
          <Snow y={430} />
        </>
      );
    case 'station':
      return (
        <>
          <Sky id={id} hue="#0f1f43" />
          <path d="M10 210 L200 130 L390 210 Z" fill="#26355d" />
          <rect x="20" y="210" width="360" height="12" fill="#1a2647" />
          {[40, 140, 260, 360].map((x) => (
            <rect key={x} x={x - 5} y="222" width="10" height="200" fill="#1a2647" />
          ))}
          <circle cx="200" cy="168" r="28" fill="#f4f8ff" stroke="#1a2647" strokeWidth="6" />
          <path d="M200 168 L200 150 M200 168 L214 176" stroke="#1b1b1f" strokeWidth="4" strokeLinecap="round" />
          <rect x="250" y="236" width="110" height="34" rx="4" fill="#0b0f1c" />
          <text x="305" y="258" textAnchor="middle" fontSize="13" fill="#ffd166" fontFamily="monospace">
            LAST 23:58
          </text>
          {/* train */}
          <rect x="214" y="300" width="186" height="94" rx="10" fill="#1d4ed8" />
          <rect x="230" y="314" width="40" height="34" rx="4" fill="#ffd98a" />
          <rect x="286" y="314" width="40" height="34" rx="4" fill="#ffd98a" />
          <rect x="214" y="372" width="186" height="10" fill="#d21034" />
          {[250, 310, 370].map((x) => (
            <circle key={x} cx={x} cy="398" r="16" fill="#1b1b1f" stroke="#7f8aa6" strokeWidth="4" />
          ))}
          <circle cx="250" cy="282" r="16" fill="#e7eef8" opacity="0.6" className="steam" />
          <circle cx="236" cy="262" r="22" fill="#e7eef8" opacity="0.45" className="steam" style={{ animationDelay: '0.8s' }} />
          {/* bench */}
          <rect x="80" y="378" width="100" height="10" rx="3" fill="#6b3f1d" />
          <rect x="80" y="360" width="100" height="8" rx="3" fill="#6b3f1d" />
          <rect x="88" y="388" width="6" height="24" fill="#1a2647" />
          <rect x="166" y="388" width="6" height="24" fill="#1a2647" />
          <Lamp x={60} y={420} id={id} />
          <Snow y={420} />
        </>
      );
    case 'bridge':
      return (
        <>
          <Sky id={id} hue="#0e2148" />
          <path d="M0 300 Q 120 250 200 250 T 400 300 V 330 H 0 Z" fill="#5b6a8c" />
          <path d="M0 330 H 400 V 520 H 0 Z" fill="#a9c6e8" />
          <path d="M0 360 Q 100 350 200 362 T 400 356" stroke="#e6f2ff" strokeWidth="3" fill="none" opacity="0.8" />
          <path d="M30 420 q60 -10 120 6 M220 470 q60 -14 140 4" stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.7" />
          <path d="M40 300 Q 200 140 360 300" fill="none" stroke="#3b4766" strokeWidth="26" />
          <path d="M40 300 Q 200 140 360 300" fill="none" stroke="#f4f8ff" strokeWidth="6" transform="translate(0 -14)" />
          {[90, 150, 200, 250, 310].map((x, i) => (
            <rect key={x} x={x - 3} y={[262, 224, 214, 224, 262][i]} width="6" height="36" fill="#3b4766" />
          ))}
          <Lamp x={118} y={276} id={id} />
          <Lamp x={300} y={286} id={id} />
          <path d="M0 330 l30 -70 30 70 Z M350 330 l26 -60 24 60 Z" fill="#0f3b2b" />
          <path d="M0 330 l30 -70 30 70" fill="none" stroke="#f4f8ff" strokeWidth="4" />
        </>
      );
    case 'workshop':
      return (
        <>
          <Sky id={id} hue="#0f2047" />
          <path d="M60 200 L200 110 L340 200 Z" fill="#4a2a14" />
          <path d="M52 200 L200 104 L348 200" fill="none" stroke="#f4f8ff" strokeWidth="10" strokeLinejoin="round" />
          <rect x="70" y="200" width="260" height="210" fill="#7a4a24" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M70 ${222 + i * 32} h260`} stroke="#5c3518" strokeWidth="3" />
          ))}
          <rect x="270" y="90" width="28" height="70" fill="#5c3518" />
          <circle cx="284" cy="70" r="14" fill="#cfd8e8" opacity="0.6" className="steam" />
          <circle cx="296" cy="48" r="18" fill="#cfd8e8" opacity="0.45" className="steam" style={{ animationDelay: '1s' }} />
          <Glow x={110} y={268} r={50} id={id} />
          <Glow x={290} y={268} r={50} id={id} />
          <rect x="90" y="246" width="46" height="44" rx="4" fill="#ffcf6b" />
          <rect x="264" y="246" width="46" height="44" rx="4" fill="#ffcf6b" />
          <rect x="166" y="290" width="68" height="120" rx="34" fill="#3d2210" />
          <circle cx="220" cy="352" r="4" fill="#f5c518" />
          <path d="M150 196 h100" stroke="#d21034" strokeWidth="10" strokeLinecap="round" />
          <text x="200" y="232" textAnchor="middle" fontSize="15" fontWeight="900" fill="#f5c518" fontFamily="Georgia, serif">
            NORTH WORKSHOP
          </text>
          <Snow y={420} />
          {/* presents */}
          <rect x="86" y="412" width="44" height="36" fill="#d21034" />
          <rect x="104" y="412" width="8" height="36" fill="#f5c518" />
          <rect x="120" y="426" width="34" height="26" fill="#1f8f5a" />
          <rect x="134" y="426" width="6" height="26" fill="#f4f8ff" />
          {/* sled */}
          <path d="M244 452 h86 q14 0 14 -14" stroke="#d21034" strokeWidth="6" fill="none" strokeLinecap="round" />
          <rect x="250" y="424" width="70" height="20" rx="6" fill="#8a2131" />
          <Lights d={[[70, 205], [140, 216], [200, 210], [260, 216], [330, 205]]} n={16} seed={1} />
        </>
      );
  }
}
