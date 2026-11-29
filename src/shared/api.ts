import type { PersonId, PlaceId, PublicCase } from './case';

export type Accusation = { who: PersonId; place: PlaceId; rightWho: boolean; rightPlace: boolean };
export type MyResult = { solved: boolean; wrong: number; score: number; found: boolean; seconds: number };

export type Me = {
  loggedIn: boolean;
  name: string | null;
  streak: number;
  best: number;
  solves: number;
  badge: string | null;
  accusations: Accusation[];
  result: MyResult | null;
  found: boolean;
  vote: PersonId | null;
  collection: Record<string, number>;
  tipShared: boolean;
};

export type BoardTip = { name: string; text: string };
export type LeaderRow = { name: string; score: number };

export type Stats = {
  players: number;
  solved: number;
  /** accusations used by solvers: "1" "2" "3", "x" = not solved */
  dist: Record<string, number>;
  /** current hunches of detectives who haven't accused yet */
  suspicion: Record<string, number>;
  board: BoardTip[];
  top: LeaderRow[];
  rank: number | null;
};

export type Reveal = { culprit: PersonId; hidden: PlaceId; keyClues: string[] };

export type StateResponse = {
  case: PublicCase;
  dayLabel: string;
  todayKey: string;
  isToday: boolean;
  tip: string;
  me: Me;
  stats: Stats;
  reveal: Reveal | null;
  channel: string;
};

export type AccuseRequest = { who: string; place: string; seconds: number };
export type AccuseResponse = { accusation: Accusation; done: boolean; state: StateResponse };
export type SimpleResponse = { ok: boolean; message: string };
export type LiveMessage = { type: 'solved' | 'vote' | 'tip'; players?: number; solved?: number; suspicion?: Record<string, number>; tip?: BoardTip };
