// Suspect portraits drawn in SVG: the coat colour and hat match the suspect's traits.
import { PEOPLE, type Suspect } from '../../shared/case';

export const COAT: Record<string, string> = { red: '#d21034', green: '#1f8f5a', blue: '#1d4ed8' };

export function Portrait({ s, size = 88, dim = false }: { s: Suspect; size?: number; dim?: boolean }) {
  const p = PEOPLE.find((x) => x.id === s.id)!;
  const coat = COAT[s.coat] ?? '#888';
  const tall = s.height === 'tall';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={{ opacity: dim ? 0.35 : 1, filter: dim ? 'grayscale(1)' : 'none' }}>
      <defs>
        <radialGradient id={`bg-${s.id}`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#2b4372" />
          <stop offset="1" stopColor="#101c3a" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="22" fill={`url(#bg-${s.id})`} />
      {/* coat */}
      <path d={`M14 100 Q 16 ${tall ? 66 : 72} 50 ${tall ? 64 : 70} Q 84 ${tall ? 66 : 72} 86 100 Z`} fill={coat} />
      <path d={`M50 ${tall ? 64 : 70} V100`} stroke="#00000033" strokeWidth="2" />
      <circle cx="50" cy="82" r="2.4" fill="#f4f8ff" />
      <circle cx="50" cy="92" r="2.4" fill="#f4f8ff" />
      {/* scarf */}
      <path d={`M34 ${tall ? 62 : 68} h32 v7 h-32 Z`} fill="#f5c518" />
      {/* head */}
      <circle cx="50" cy={tall ? 42 : 48} r="17" fill={p.skin} />
      <path d={`M33 ${tall ? 40 : 46} q17 -20 34 0 q-4 -16 -17 -16 q-13 0 -17 16Z`} fill={p.hair} />
      <circle cx="44" cy={tall ? 44 : 50} r="1.8" fill="#1b1b1f" />
      <circle cx="56" cy={tall ? 44 : 50} r="1.8" fill="#1b1b1f" />
      <path d={`M45 ${tall ? 50 : 56} q5 4 10 0`} stroke="#1b1b1f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="40" cy={tall ? 48 : 54} r="3" fill="#ff8a8a" opacity="0.45" />
      <circle cx="60" cy={tall ? 48 : 54} r="3" fill="#ff8a8a" opacity="0.45" />
      {/* hat */}
      {s.hat === 'top hat' && (
        <g>
          <rect x="37" y={tall ? 12 : 18} width="26" height="20" fill="#1b1b1f" />
          <rect x="31" y={tall ? 30 : 36} width="38" height="5" rx="2" fill="#1b1b1f" />
          <rect x="37" y={tall ? 26 : 32} width="26" height="4" fill="#d21034" />
        </g>
      )}
      {s.hat === 'bobble hat' && (
        <g>
          <path d={`M33 ${tall ? 36 : 42} q17 -26 34 0 Z`} fill={coat} />
          <rect x="32" y={tall ? 33 : 39} width="36" height="6" rx="3" fill="#f4f8ff" />
          <circle cx="50" cy={tall ? 15 : 21} r="6" fill="#f4f8ff" />
        </g>
      )}
      {s.hat === 'hood' && <path d={`M29 ${tall ? 56 : 62} q-2 -36 21 -36 q23 0 21 36 q-4 -26 -21 -26 q-17 0 -21 26 Z`} fill={coat} />}
    </svg>
  );
}

export const BOOT_ICON: Record<string, string> = { zigzag: '⩘⩗', star: '✦✦', smooth: '▬▬' };
