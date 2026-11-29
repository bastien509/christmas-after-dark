// Christmas After Dark demo timeline (59.5 s). window.render(t) draws the frame at time t and waits for video seeks.
(() => {
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const p = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    out: (x) => 1 - Math.pow(1 - x, 3),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  const lerp = (a, b, x) => a + (b - a) * x;
  const set = (el, st) => { if (typeof el === 'string') el = $(el); if (el) Object.assign(el.style, st); };
  const rise = (el, t, a, d = 0.7, dy = 40) => { const x = E.out(p(t, a, a + d)); set(el, { opacity: x, transform: `translateY(${(1 - x) * dy}px)` }); return x; };
  const slide = (el, t, a, d = 0.6) => { const x = E.out(p(t, a, a + d)); set(el, { opacity: x, transform: `translateX(${(1 - x) * 80}px)` }); };
  const pop = (el, t, a) => { const x = E.back(p(t, a, a + 0.55)); set(el, { opacity: p(t, a, a + 0.25), transform: `scale(${0.6 + 0.4 * x})` }); };
  const pending = [];
  const seek = (id, time) => {
    const v = $(id); if (!v) return;
    const target = Math.max(0, Math.min(time, (v.duration || 1e9) - 0.04));
    if (Math.abs(v.currentTime - target) < 0.001 && v.readyState >= 2) return;
    pending.push(new Promise((res) => { const done = () => { v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); v.currentTime = target; setTimeout(res, 4000); }));
  };
  const map = (lt, pts) => {
    if (lt <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [ta, sa] = pts[i - 1]; const [tb, sb] = pts[i];
      if (lt <= tb) return lerp(sa, sb, (lt - ta) / (tb - ta));
    }
    return pts[pts.length - 1][1];
  };
  const phoneIn = (id, t, a) => { const x = E.out(p(t, a, a + 0.9)); set(id, { opacity: x, transform: `translateY(${(1 - x) * 80}px) rotate(${(1 - x) * -3}deg)` }); };

  const S = { s1: [0, 6.1], s2: [5.8, 13.4], s3: [13.1, 21.7], s4: [21.4, 29.0], s5: [28.7, 35.0], s6: [34.7, 41.6], s7: [41.3, 47.6], s8: [47.3, 54.0], s9: [53.7, 59.5] };
  const FADE = 0.4;

  // narration: [start, duration, text]  (durations of the trimmed, 1.07× voice files)
  const VO = [
    [0.4, 5.31, "Hello! It's Christmas, and I built a Christmas game for Reddit: Christmas After Dark."],
    [6.0, 7.06, 'Every night at midnight, something precious disappears in a little Christmas town, and five townsfolk were out in the snow.'],
    [13.3, 8.02, 'You are the detective. Search five places, tap to find clues, and rule suspects out by their coat, boots, hat and height.'],
    [21.55, 7.11, 'Every player gets a different secret witness tip. Share it on the Investigation Board, and the whole subreddit cracks the case together.'],
    [28.9, 5.74, 'The town suspicion meter shows who everyone suspects, live. But the crowd can be wrong.'],
    [34.85, 6.43, 'You have three accusations: who did it, and where it is hidden. Then the truth is revealed.'],
    [41.5, 5.82, 'Points, streak badges, hidden collectibles and a nightly leaderboard bring detectives back every night.'],
    [47.52, 6.18, 'A solver guarantees every case has exactly one answer, and the server checks every accusation.'],
    [53.9, 4.38, 'Christmas After Dark. A new mystery every night, solved together.'],
  ];
  const CUES = [];
  VO.forEach(([a, d, txt]) => {
    const parts = txt.match(/[^.!?:,]+[.!?:,]?/g).map((s) => s.trim()).filter(Boolean);
    const merged = [];
    parts.forEach((s) => { if (merged.length && (merged[merged.length - 1].length < 34 || s.length < 22) && (merged[merged.length - 1] + s).length < 80) merged[merged.length - 1] += ' ' + s; else merged.push(s); });
    const total = merged.reduce((s, x) => s + x.length, 0);
    let c = a;
    merged.forEach((s) => { const dd = (d * s.length) / total; CUES.push([c, c + dd, s.replace(/,$/, '')]); c += dd; });
  });
  window.CUES = CUES; window.VO = VO;

  // background: falling snow + string of lights
  const FL = [];
  const flakes = $('flakes');
  if (flakes) for (let i = 0; i < 70; i++) {
    const el = document.createElement('i'); const s = 3 + (i * 7) % 6;
    Object.assign(el.style, { width: s + 'px', height: s + 'px', left: ((i * 137) % 1920) + 'px', opacity: 0.25 + ((i * 13) % 50) / 100 });
    flakes.appendChild(el); FL.push({ el, sp: 40 + (i * 29) % 70, off: (i * 211) % 1120, sw: (i % 5) * 6 });
  }
  const lights = $('lights'); const BULBS = [];
  if (lights) {
    let svg = '<path d="M0 6 Q 120 30 240 6 T 480 6 T 720 6 T 960 6 T 1200 6 T 1440 6 T 1680 6 T 1920 6" stroke="#1d2a4a" stroke-width="3" fill="none"/>';
    const cols = ['#D21034', '#F5C518', '#1f9d55', '#ffffff', '#ff8a3d'];
    for (let i = 0; i < 32; i++) { const x = 30 + i * 60; const y = 6 + 18 * Math.sin(((x % 240) / 240) * Math.PI); svg += `<circle id="b${i}" cx="${x}" cy="${y + 8}" r="7" fill="${cols[i % 5]}"/>`; }
    lights.innerHTML = svg; for (let i = 0; i < 32; i++) BULBS.push($(`b${i}`));
  }
  const bg = (t) => {
    FL.forEach((f) => { const y = (f.off + t * f.sp) % 1120 - 20; set(f.el, { transform: `translate(${Math.sin(t * 0.8 + f.off) * f.sw}px, ${y}px)` }); });
    BULBS.forEach((b, i) => b && b.setAttribute('opacity', 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7))));
  };

  const scenes = {
    s1(t) {
      rise('s1k', t, 0.2); rise('s1h', t, 0.4, 0.7, 30);
      const l = E.back(p(t, 1.3, 2.1)); set('s1logo', { opacity: p(t, 1.3, 1.6), transform: `scale(${0.75 + 0.25 * l})`, transformOrigin: '0 50%' });
      rise('s1a', t, 3.3, 0.7, 30);
      phoneIn('s1p', t, 0.5);
      seek('v1', map(t, [[0, 0.3], [6.1, 5.6]]));
    },
    s2(t) {
      const a = 5.8, lt = t - a;
      phoneIn('s2p', t, a + 0.1);
      rise('s2k', t, a + 0.3); rise('s2t', t, a + 0.5, 0.8, 50); rise('s2s', t, a + 2.0, 0.7, 24);
      document.querySelectorAll('#s2items .chip').forEach((c, i) => pop(c, t, a + 3.4 + i * 0.22));
      seek('v2', map(lt, [[0, 0.3], [7.6, 6.0]]));
    },
    s3(t) {
      const a = 13.1, lt = t - a;
      phoneIn('s3p', t, a + 0.1);
      rise('s3k', t, a + 0.3); rise('s3t', t, a + 0.5, 0.7, 30);
      slide('c31', t, a + 0.4); slide('c32', t, a + 1.4); slide('c33', t, a + 2.9); slide('c34', t, a + 6.3);
      const segs = [[0, 2.3, [[0, 6.2], [2.3, 9.0]]], [2.3, 4.4, [[2.3, 13.2], [4.4, 16.2]]], [4.4, 6.2, [[4.4, 26.2], [6.2, 31.0]]], [6.2, 8.6, [[6.2, 33.3], [8.6, 37.6]]]];
      const s = segs.find(([s0, s1]) => lt >= s0 && lt < s1) || (lt < 0 ? segs[0] : segs[3]);
      seek('v3', map(lt, s[2]));
      set('s3tag', { opacity: p(lt, 0.6, 1.0) });
    },
    s4(t) {
      const a = 21.4, lt = t - a;
      phoneIn('s4p', t, a + 0.1);
      rise('s4k', t, a + 0.3); rise('s4t', t, a + 0.5, 0.8, 50); rise('s4s', t, a + 1.0, 0.7, 24);
      slide('c41', t, a + 1.2); slide('c42', t, a + 3.2); slide('c43', t, a + 5.0);
      seek('v4', map(lt, [[0, 41.5], [2.0, 43.5], [7.6, 46.3]]));
      set('s4tag', { opacity: p(lt, 1.5, 1.9) });
    },
    s5(t) {
      const a = 28.7, lt = t - a;
      phoneIn('s5p', t, a + 0.1);
      rise('s5k', t, a + 0.3); rise('s5t', t, a + 0.5, 0.8, 50);
      rise('s5m', t, a + 0.7, 0.6, 30);
      [['m1', 31], ['m2', 23], ['m3', 8]].forEach(([id, v], i) => set(id, { width: `${E.out(p(lt, 1.0 + i * 0.2, 2.0 + i * 0.2)) * v * 2.4}%` }));
      pop('s5c', t, a + 2.6); slide('c51', t, a + 4.0);
      seek('v5', map(lt, [[0, 37.6], [6.3, 40.9]]));
    },
    s6(t) {
      const a = 34.7, lt = t - a;
      phoneIn('s6p', t, a + 0.1);
      rise('s6k', t, a + 0.3); rise('s6t', t, a + 0.5, 0.8, 40);
      slide('c61', t, a + 0.4); slide('c62', t, a + 2.0); slide('c63', t, a + 3.9);
      seek('v6', map(lt, [[0, 48.4], [2.6, 53.3], [3.6, 56.0], [6.9, 60.6]]));
      set('s6tag', { opacity: lt < 3.6 ? p(lt, 0.6, 1.0) : 1 - p(lt, 3.6, 3.9) });
    },
    s7(t) {
      const a = 41.3, lt = t - a;
      phoneIn('s7p', t, a + 0.1);
      rise('s7k', t, a + 0.3); rise('s7t', t, a + 0.5, 0.8, 40);
      slide('c71', t, a + 0.3); slide('c72', t, a + 1.6); slide('c73', t, a + 3.0); slide('c74', t, a + 4.4);
      seek('v7', map(lt, [[0, 60.6], [1.4, 61.6], [6.3, 68.8]]));
    },
    s8(t) {
      const a = 47.3;
      rise('s8k', t, a + 0.3); rise('s8t', t, a + 0.5, 0.8, 40);
      rise('s8c', t, a + 0.9, 0.8, 60); rise('s8r', t, a + 2.2, 0.7, 40);
      document.querySelectorAll('#s8chips .chip').forEach((c, i) => pop(c, t, a + 3.4 + i * 0.25));
    },
    s9(t) {
      const a = 53.7;
      phoneIn('s9p', t, a + 0.2);
      const l = E.back(p(t, a + 0.3, a + 1.1)); set('s9logo', { opacity: p(t, a + 0.3, a + 0.6), transform: `scale(${0.75 + 0.25 * l})`, transformOrigin: '0 50%' });
      rise('s9s', t, a + 1.3, 0.7, 30); rise('s9u', t, a + 2.3, 0.7, 20);
    },
  };

  window.ready = async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('video')].map((v) => (v.readyState >= 1 ? 1 : new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true })))));
  };

  window.render = async (t) => {
    pending.length = 0;
    bg(t);
    for (const [id, [s, e]] of Object.entries(S)) {
      const vis = Math.min(s === 0 ? 1 : p(t, s, s + FADE), 1 - p(t, e - FADE, e));
      const el = $(id);
      el.style.opacity = t < s || t > e ? 0 : vis;
      if (t >= s - 0.01 && t <= e + 0.01) scenes[id](t);
    }
    const cue = CUES.find(([a, b]) => t >= a && t < b);
    const cap = $('cap');
    if (cue) { cap.textContent = cue[2]; cap.style.opacity = Math.min(p(t, cue[0], cue[0] + 0.12), 1 - p(t, cue[1] - 0.1, cue[1])); } else cap.style.opacity = 0;
    const ch = [[0, 13.1], [13.1, 21.4], [21.4, 34.7], [34.7, 47.3], [47.3, 58.4]];
    set('chapters', { opacity: p(t, 1, 1.6) * (1 - p(t, 57.8, 58.4)) });
    ch.forEach(([a, b], i) => set(`cb${i}`, { width: `${p(t, a, b) * 100}%` }));
    set('fade', { opacity: p(t, 58.7, 59.45) });
    await Promise.all(pending);
  };
})();
