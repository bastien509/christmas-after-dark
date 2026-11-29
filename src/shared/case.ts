// Christmas After Dark: the daily case engine. Shared by client and server.
//
// Each day: 5 suspects (with coat, boots, hat, height), 5 places, a stolen object.
// One suspect is the thief and the object is hidden in one place.
// Clues are true facts. A solver checks that, with the main clues, exactly one suspect
// and one hiding place remain, and that no two clues alone are enough (you must combine).

export const PLACES = [
  { id: 'square', name: 'Christmas Square', ref: 'Christmas Square' },
  { id: 'toys', name: 'Toy Store', ref: 'the Toy Store' },
  { id: 'station', name: 'Train Station', ref: 'the Train Station' },
  { id: 'bridge', name: 'Frozen Bridge', ref: 'the Frozen Bridge' },
  { id: 'workshop', name: 'Santa’s Workshop', ref: 'Santa’s Workshop' },
] as const;
export type PlaceId = (typeof PLACES)[number]['id'];

export const TRAITS = {
  coat: ['red', 'green', 'blue'],
  boots: ['zigzag', 'star', 'smooth'],
  hat: ['bobble hat', 'top hat', 'hood'],
  height: ['tall', 'short'],
} as const;
export type TraitKey = keyof typeof TRAITS;
export const TRAIT_KEYS: TraitKey[] = ['coat', 'boots', 'hat', 'height'];

export const PEOPLE = [
  { id: 'clara', name: 'Clara', job: 'the baker', skin: '#f1c7a5', hair: '#7a4b2a' },
  { id: 'nico', name: 'Nico', job: 'the train conductor', skin: '#8d5524', hair: '#1d1d1d' },
  { id: 'ingrid', name: 'Ingrid', job: 'the ice skater', skin: '#f6d2b8', hair: '#e8d27a' },
  { id: 'felix', name: 'Felix', job: 'the carol singer', skin: '#c68642', hair: '#3b2414' },
  { id: 'mabel', name: 'Mabel', job: 'the postwoman', skin: '#e0ac69', hair: '#a8a8a8' },
  { id: 'otto', name: 'Otto', job: 'the snowplough driver', skin: '#f3d0b0', hair: '#c2491d' },
  { id: 'rosa', name: 'Rosa', job: 'the florist', skin: '#6b3f1d', hair: '#120c08' },
  { id: 'holloway', name: 'Mr. Holloway', job: 'the old toymaker', skin: '#eac0a0', hair: '#ececec' },
] as const;
export type PersonId = (typeof PEOPLE)[number]['id'];

/** Townsfolk who give alibis (never suspects). */
const WITNESSES = ['Grandma Pearl', 'the Mayor', 'little Tomas', 'Bishop Agnes', 'Night watchman Lev', 'Mrs. Okafor'];

export const STOLEN = [
  { id: 'star', thing: 'the Christmas Star', from: 'the top of the great tree', title: 'Who stole the Christmas Star?' },
  { id: 'bell', thing: 'the Golden Bell', from: 'the bell tower', title: 'Who took the Golden Bell?' },
  { id: 'musicbox', thing: 'the silver music box', from: 'the Toy Store window', title: 'Who took the silver music box?' },
  { id: 'recipe', thing: 'Grandma Pearl’s gingerbread recipe', from: 'the bakery', title: 'Who stole the gingerbread recipe?' },
  { id: 'lantern', thing: 'the station’s glass lantern', from: 'platform 1', title: 'Who took the station lantern?' },
  { id: 'key', thing: 'the workshop master key', from: 'the workshop door', title: 'Who stole the workshop key?' },
  { id: 'sleighbells', thing: 'the Mayor’s sleigh bells', from: 'the town hall', title: 'Who took the sleigh bells?' },
] as const;

export const COLLECTIBLES = [
  { id: 'bell', name: 'Golden Christmas Bell', icon: '🔔' },
  { id: 'key', name: 'Santa’s Lost Key', icon: '🗝️' },
  { id: 'flake', name: 'Magical Snowflake', icon: '❄️' },
  { id: 'fragment', name: 'Christmas Star Fragment', icon: '⭐' },
  { id: 'coin', name: 'Frozen Christmas Coin', icon: '🪙' },
  { id: 'ornament', name: 'Glass Ornament', icon: '🔮' },
  { id: 'candy', name: 'Peppermint Cane', icon: '🍬' },
  { id: 'mitten', name: 'Tiny Red Mitten', icon: '🧤' },
  { id: 'ticket', name: 'Golden Train Ticket', icon: '🎫' },
  { id: 'acorn', name: 'Silver Acorn', icon: '🌰' },
  { id: 'gift', name: 'Lost Little Gift', icon: '🎁' },
  { id: 'candle', name: 'Midnight Candle', icon: '🕯️' },
] as const;

export type Suspect = { id: PersonId; coat: string; boots: string; hat: string; height: string };

export type Clue =
  | { kind: 'trait'; trait: TraitKey; value: string }
  | { kind: 'notTrait'; trait: TraitKey; value: string }
  | { kind: 'alibi'; who: PersonId; witness: string; where: PlaceId }
  | { kind: 'notPlace'; place: PlaceId }
  | { kind: 'placeAmong'; places: PlaceId[] };

/** A clue as it appears in a location. spot: 0..2 hotspot in that place. */
export type Placed = { place: PlaceId; spot: number; clue: Clue; text: string };

export type CaseFile = {
  key: string;
  num: number;
  stolen: (typeof STOLEN)[number];
  suspects: Suspect[];
  clues: Placed[];
  /** Ambient finds that are not evidence. */
  flavour: { place: PlaceId; spot: number; text: string }[];
  collectible: { place: PlaceId; spot: number; id: (typeof COLLECTIBLES)[number]['id'] };
  tips: { clue: Clue; text: string }[];
  culprit: PersonId;
  hidden: PlaceId;
};

export const MAX_ACCUSATIONS = 3;
export const SPOTS = 3;

// ---------------------------------------------------------------- seeded random

export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
function shuffle<T>(r: () => number, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// ---------------------------------------------------------------- solving

export const personName = (id: PersonId) => PEOPLE.find((p) => p.id === id)!.name;
export const placeName = (id: PlaceId) => PLACES.find((p) => p.id === id)!.name;
/** The place inside a sentence, with "the" where English needs it. */
export const placeRef = (id: PlaceId) => PLACES.find((p) => p.id === id)!.ref;

/** Suspects still possible after these clues. */
export function candidates(suspects: Suspect[], clues: Clue[]): PersonId[] {
  return suspects
    .filter((s) =>
      clues.every((c) => {
        if (c.kind === 'trait') return s[c.trait] === c.value;
        if (c.kind === 'notTrait') return s[c.trait] !== c.value;
        if (c.kind === 'alibi') return s.id !== c.who;
        return true;
      })
    )
    .map((s) => s.id);
}

/** Hiding places still possible after these clues. */
export function placeCandidates(clues: Clue[]): PlaceId[] {
  return PLACES.map((p) => p.id).filter((id) =>
    clues.every((c) => (c.kind === 'notPlace' ? c.place !== id : c.kind === 'placeAmong' ? c.places.includes(id) : true))
  );
}

// ---------------------------------------------------------------- wording

const W = {
  coat: (v: string, at: string) => `A scrap of ${v} wool is caught on a nail at ${at}. The thief wore a ${v} coat.`,
  boots: (v: string) =>
    v === 'zigzag' ? 'Fresh footprints in the snow, with a zigzag sole. The thief wears zigzag boots.' : v === 'star' ? 'Footprints with little stars pressed into the snow. The thief wears star-soled boots.' : 'Footprints with perfectly smooth soles lead away. The thief wears smooth boots.',
  hat: (v: string) =>
    v === 'top hat' ? 'A snowman’s scarf was knocked off at top-hat height. The thief wore a top hat.' : v === 'hood' ? 'A carol singer saw someone hurry past with their hood up. The thief wore a hood.' : 'A woolly bobble lies in the snow. The thief wore a bobble hat.',
  height: (v: string) => (v === 'tall' ? 'The latch was opened from high up, out of a child’s reach. The thief is tall.' : 'A crate was dragged under the window to climb up. The thief is short.'),
  notCoat: (v: string) => `Only white snow on the bench: nobody in a ${v} coat sat here. The thief was not wearing ${v}.`,
  notBoots: (v: string) => `The snow shows no ${v} soles anywhere near the scene. The thief does not wear ${v} boots.`,
  notHat: (v: string) => `A witness is sure: whoever it was had no ${v}.`,
  notHeight: (v: string) => `The footprints are too ${v === 'tall' ? 'close together for a tall person' : 'far apart for a short person'}. The thief is not ${v}.`,
  alibi: (who: string, witness: string, where: string) => `${capital(witness)}: “${who} was with me at ${where} from 11 until long after midnight.” ${who} could not be the thief.`,
  notPlace: (p: PlaceId) =>
    ({
      square: 'The square was full of carollers all night. Nothing could be hidden there unseen.',
      toys: 'The Toy Store was locked with three padlocks. Nothing new is inside.',
      station: 'The night watchman searched every bench at the station. Nothing is hidden there.',
      bridge: 'The Frozen Bridge was swept clean at dawn. Nothing is hidden on it.',
      workshop: 'Santa’s Workshop was guarded by the elves all night. Nothing was hidden there.',
    })[p],
  placeAmong: (ps: PlaceId[], thing: string) => `A faint glitter trail from ${thing} leads either toward ${placeRef(ps[0]!)} or ${placeRef(ps[1]!)}.`,
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function clueText(c: Clue, at: PlaceId, thing: string): string {
  switch (c.kind) {
    case 'trait':
      return c.trait === 'coat' ? W.coat(c.value, placeRef(at)) : W[c.trait](c.value);
    case 'notTrait':
      return c.trait === 'coat' ? W.notCoat(c.value) : c.trait === 'boots' ? W.notBoots(c.value) : c.trait === 'hat' ? W.notHat(c.value) : W.notHeight(c.value);
    case 'alibi':
      return W.alibi(personName(c.who), c.witness, placeRef(c.where));
    case 'notPlace':
      return W.notPlace(c.place);
    case 'placeAmong':
      return W.placeAmong(c.places, thing);
  }
}

const FLAVOUR: Record<PlaceId, string[]> = {
  square: ['The great tree’s lights blink in red and gold. Nothing unusual here.', 'A snowman with a carrot nose keeps watch. It saw nothing.', 'A stall still smells of roasted chestnuts.'],
  toys: ['Wooden soldiers line the shelf, perfectly still.', 'A rocking horse creaks softly in the draught.', 'A sign on the door: “Back at 9am, Merry Christmas!”'],
  station: ['The departure board flickers: last train 23:58.', 'A forgotten umbrella hangs on the bench.', 'Steam still curls from the sleeping engine.'],
  bridge: ['The river below is frozen solid.', 'Lanterns sway gently on the railings.', 'Skate marks curl across the ice.'],
  workshop: ['Ribbons and wrapping paper everywhere.', 'A half-painted rocking horse waits for morning.', 'Sawdust and the smell of pine.'],
};

// ---------------------------------------------------------------- generation

/** Number of main clues for a day (more on weekends and around Christmas). */
export function clueCount(key: string): number {
  const d = new Date(`${key}T12:00:00Z`);
  const day = d.getUTCDate(), m = d.getUTCMonth();
  if (m === 11 && day >= 22 && day <= 25) return 7;
  return 6 + (d.getUTCDay() === 0 || d.getUTCDay() === 6 ? 1 : 0); // = suspect clues + 3
}

/** Each week shows every stolen item once, in a shuffled order, and never the same item two nights running. */
export function stolenIndex(num: number): number {
  const order = (block: number) => shuffle(rng(hashString(`afterdark-stolen:${block}`)), STOLEN.map((_, i) => i));
  const i = Math.max(0, num - 1);
  const block = Math.floor(i / STOLEN.length);
  const o = order(block);
  if (block > 0 && o[0] === order(block - 1)[STOLEN.length - 1]) [o[0], o[1]] = [o[1]!, o[0]!];
  return o[i % STOLEN.length]!;
}

export function generateCase(key: string, num: number): CaseFile {
  const r = rng(hashString(`afterdark:${key}`));
  for (let attempt = 0; attempt < 600; attempt++) {
    const people = shuffle(r, PEOPLE.map((p) => p.id)).slice(0, 5);
    const sig = (s: Suspect) => `${s.coat}|${s.boots}|${s.hat}|${s.height}`;
    // The thief, then four lookalikes: each innocent shares 1 to 3 traits with the thief
    // (never all 4), so single clues and pairs of clues are not enough.
    const culprit: Suspect = { id: people[0]!, coat: pick(r, TRAITS.coat), boots: pick(r, TRAITS.boots), hat: pick(r, TRAITS.hat), height: pick(r, TRAITS.height) };
    const suspects: Suspect[] = [culprit];
    for (const id of people.slice(1)) {
      const shared = new Set(shuffle(r, TRAIT_KEYS.slice()).slice(0, 1 + Math.floor(r() * 3)));
      const s: Suspect = { id, coat: '', boots: '', hat: '', height: '' };
      for (const t of TRAIT_KEYS) s[t] = shared.has(t) ? culprit[t] : pick(r, TRAITS[t].filter((v) => v !== culprit[t]));
      suspects.push(s);
    }
    if (new Set(suspects.map(sig)).size < 5) continue;
    shuffle(r, suspects);
    const hidden = pick(r, PLACES).id;
    const stolen = STOLEN[stolenIndex(num)]!;

    // the pool of true clues
    const suspectPool: Clue[] = [];
    for (const t of TRAIT_KEYS) {
      suspectPool.push({ kind: 'trait', trait: t, value: culprit[t] });
      for (const v of TRAITS[t]) if (v !== culprit[t] && suspects.some((s) => s[t] === v)) suspectPool.push({ kind: 'notTrait', trait: t, value: v });
    }
    for (const s of suspects) if (s.id !== culprit.id) suspectPool.push({ kind: 'alibi', who: s.id, witness: pick(r, WITNESSES), where: pick(r, PLACES).id });
    const wrongPlaces = PLACES.map((p) => p.id).filter((p) => p !== hidden);
    const placePool: Clue[] = wrongPlaces.map((p) => ({ kind: 'notPlace', place: p }) as Clue);
    for (const w of wrongPlaces) placePool.push({ kind: 'placeAmong', places: shuffle(r, [hidden, w]) });
    // useful = eliminates someone / something
    const useful = suspectPool.filter((c) => candidates(suspects, [c]).length < 5);

    const minS = clueCount(key) - 3; // suspect clues needed: 3 on weekdays, more on weekends and Christmas
    for (let tries = 0; tries < 80; tries++) {
      // Build the suspect clues step by step: each new clue must rule out someone.
      let sClues: Clue[] = [];
      for (const c of shuffle(r, useful.slice())) {
        if (candidates(suspects, [...sClues, c]).length < candidates(suspects, sClues).length) sClues.push(c);
        if (candidates(suspects, sClues).length === 1) break;
      }
      if (candidates(suspects, sClues).length !== 1) continue;
      // drop clues that don't matter
      sClues = sClues.filter((_c, i, all) => candidates(suspects, all.filter((_, j) => j !== i)).length > 1);
      if (candidates(suspects, sClues).length !== 1 || sClues.length < minS) continue;
      // must combine: no pair of clues names the thief
      let tooEasy = false;
      for (let i = 0; i < sClues.length && !tooEasy; i++) for (let j = i + 1; j < sClues.length; j++) if (candidates(suspects, [sClues[i]!, sClues[j]!]).length === 1) tooEasy = true;
      if (tooEasy) continue;
      // hiding place: a glitter trail toward two places + a fact that rules one of them out
      const decoy = pick(r, wrongPlaces);
      const pClues: Clue[] = [{ kind: 'placeAmong', places: shuffle(r, [hidden, decoy]) }, { kind: 'notPlace', place: decoy }];
      const main = [...sClues, ...pClues];

      // place clues around the city: one in every location first, then at most 2 per location
      const order = shuffle(r, main.slice());
      const placeOrder = shuffle(r, PLACES.map((p) => p.id as PlaceId));
      const perPlace: Record<string, number> = {};
      const placed: Placed[] = [];
      const used = new Set<string>();
      order.forEach((c, i) => {
        const place = i < placeOrder.length ? placeOrder[i]! : shuffle(r, placeOrder.filter((p) => (perPlace[p] ?? 0) < 2))[0]!;
        const spot = shuffle(r, [0, 1, 2]).find((sp) => !used.has(`${place}${sp}`))!;
        used.add(`${place}${spot}`);
        perPlace[place] = (perPlace[place] ?? 0) + 1;
        placed.push({ place, spot, clue: c, text: clueText(c, place, stolen.thing) });
      });
      const slots = shuffle(r, PLACES.flatMap((p) => [0, 1, 2].map((spot) => ({ place: p.id as PlaceId, spot }))));
      const free = slots.filter((s) => !used.has(`${s.place}${s.spot}`));
      const colSlot = free[0]!;
      const flavour = free.slice(1).map((s) => ({ place: s.place, spot: s.spot, text: FLAVOUR[s.place][s.spot]! }));
      // Tips are clues the case file does not already hold (compared by value, not identity).
      const inCase = new Set([...sClues, ...pClues].map((c) => JSON.stringify(c)));
      const leftovers = [...useful, ...placePool].filter((c, i, all) => !inCase.has(JSON.stringify(c)) && all.findIndex((x) => JSON.stringify(x) === JSON.stringify(c)) === i);
      const tips = leftovers.map((c) => ({ clue: c, text: clueText(c, pick(r, PLACES).id, stolen.thing) }));
      if (tips.length < 2) continue;
      return {
        key,
        num,
        stolen,
        suspects,
        clues: placed,
        flavour,
        collectible: { place: colSlot.place, spot: colSlot.spot, id: COLLECTIBLES[num % COLLECTIBLES.length]!.id },
        tips,
        culprit: culprit.id,
        hidden,
      };
    }
  }
  throw new Error(`could not build a case for ${key}`);
}

/** The player's private witness tip: the same for a player all day, different between players. */
export function tipFor(c: CaseFile, userKey: string) {
  return c.tips[hashString(`${c.key}:${userKey}`) % c.tips.length]!;
}

/** The case as players see it: no culprit, no hiding place, no unused tips. */
export type PublicCase = Omit<CaseFile, 'culprit' | 'hidden' | 'tips' | 'clues'> & { clues: { place: PlaceId; spot: number; text: string; kind: Clue['kind'] }[] };
export function publicCase(c: CaseFile): PublicCase {
  const { culprit: _c, hidden: _h, tips: _t, clues, ...rest } = c;
  void _c;
  void _h;
  void _t;
  return { ...rest, clues: clues.map((p) => ({ place: p.place, spot: p.spot, text: p.text, kind: p.clue.kind })) };
}

export function scoreFor(solved: boolean, wrong: number, found: boolean): number {
  if (!solved) return 0;
  return 1000 - wrong * 300 + (found ? 100 : 0);
}

export const BADGES = [
  { days: 2, name: 'Snowflake', icon: '❄️' },
  { days: 5, name: 'Christmas Detective', icon: '🔎' },
  { days: 7, name: 'Golden Bell', icon: '🔔' },
  { days: 14, name: 'Master Investigator', icon: '🕵️' },
  { days: 24, name: 'Christmas Hero', icon: '🎄' },
] as const;
export function badgeFor(best: number) {
  return [...BADGES].reverse().find((b) => best >= b.days) ?? null;
}
