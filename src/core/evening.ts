import type { BoardState } from './board';
import { clockOf, conditionMet, eventCard, metagameFor, previousDay, quartersOf, type BacklogEntry } from './metagame';
import type { Beisl, BeislEvening, CaseResult, Condition, Content, Evening, Figure, Mood, Talk, TalkAnswer, TalkNode, VariantText } from './types';

/*
 * The evening in the Beisl (SPEC 3 „Abend“, 4.5a, 7.11, 9). Pure functions, no
 * DOM, no story: the code knows no figure, no seat of a figure, no hour and no
 * text of the Beisl. Saved are only the choices (`evenings`); trust, mosaic,
 * breaches, hunches, the beer mat, arrival, „ausgeschlafen“ and the hangover
 * are computed from them and the content.
 */

/** One step of an evening in the Beisl, in order (SPEC 9). */
export type EveningStep =
  /** The talk on arrival, with the indices of the answers chosen (index in the JSON list). Kept once it was answered or closed. */
  | { opening: number[] }
  | { talk: string; answers: number[]; escaped?: true }
  | { newspaper: true }
  | { fifth: 'accept' | 'decline' }
  | { left: true };

export interface EveningRecord {
  choice: 'beisl' | 'home';
  steps?: EveningStep[];
}

/** Per day the evening chosen (SPEC 9). */
export type Evenings = Record<number, EveningRecord>;

/** What the evening reads from the game state. */
export interface EveningGameState {
  day: number;
  results: readonly CaseResult[];
  flags: readonly string[];
  late: readonly number[];
  board: BoardState;
  eventChoices: Readonly<Record<string, number | null>>;
  backlog: readonly BacklogEntry[];
  evenings?: Evenings;
}

/** A counted mosaic piece: the first time with day and slot (SPEC 3, Mosaik). */
export interface Leak {
  id: string;
  day: number;
  slot: string;
}

/** What lasts across evenings: trust per figure, mosaic, breaches, hunches in the order they came. */
export interface Standing {
  trust: Record<string, number>;
  leaks: Leak[];
  breaches: number;
  hunches: string[];
}

/** How a slot was spent: before arrival, a talk, the newspaper, or still open (`null`). */
export type SlotUse = { kind: 'work' } | { kind: 'talk'; talk: string; figure: string } | { kind: 'newspaper' } | null;

/** What the dialog shows: the reply above the text of a node, its answers (visible ones, with their index in the JSON list). */
export interface DialogView {
  /** `null` for the opening and the offer of the fifth Achterl. */
  talk: string | null;
  figure: string;
  /** Reply of the figure to the last answer, above the text. */
  pre: string | null;
  /** Text of the node; `null` when only a closing reply is shown. */
  text: string | null;
  mood: Mood;
  answers: { index: number; tone?: string; text: string }[];
  /** True if the talk has ended: only `ui.beisl.endTalk` remains. */
  ended: boolean;
}

/** One word on the beer mat with its rank: 3 answer with a counted mosaic piece, 2 node with a hunch, 1 the rest. */
interface MatWord {
  word: string;
  rank: number;
}

/** The evening of a day replayed from its steps. */
export interface EveningReplay {
  day: number;
  /** Index of the slot of arrival in `beisl.slots`. */
  arrival: number;
  /** Index of the current slot; while a talk runs, its slot. `slots.length` once the slots are used up. */
  slot: number;
  uses: SlotUse[];
  drunk: number;
  /** Daniel has the fifth Achterl (from the offer or an answer with `fifth`): loose tongue, hangover the next day. */
  fifth: boolean;
  /** The fifth Achterl has been offered (once per evening). */
  offered: boolean;
  /** Talks begun this evening, in order. */
  talks: string[];
  /** The opening is over. */
  openingDone: boolean;
  /** The talk running now (opening included), if any. */
  dialog: DialogView | null;
  /** How the last talk ended, for the dialog right after the last answer (not saved). */
  lastEnd: DialogView | null;
  left: boolean;
  /** No slot left or Daniel went home: the beer mat follows. */
  over: boolean;
  /** At most four words for the beer mat (SPEC 3, Bierdeckel), in the order of the evening. */
  mat: string[];
  /** Hunches that came this evening, in order. */
  hunches: string[];
  standing: Standing;
}

// ---------- Content lookups ----------

export const eveningOf = (content: Content, day: number): Evening | undefined => content.days.find((d) => d.day === day)?.evening;

export const figureOf = (content: Content, id: string): Figure | undefined => content.figures?.find((f) => f.id === id);

export const hunchOf = (content: Content, id: string) => content.hunches?.find((h) => h.id === id);

/** The Beisl of the act of the day (`metagame.beisl`). */
export const beislOf = (content: Content, day: number): Beisl | undefined => metagameFor(content, day).beisl;

/** Trust of every figure at the start of the game. */
export const startTrust = (content: Content): Record<string, number> => Object.fromEntries((content.figures ?? []).map((f) => [f.id, f.trust]));

/** Trust stage 0 to 3 (`ui.beisl.trust0` to `trust3`). */
export const trustStage = (trust: number): number => Math.max(0, Math.min(3, Math.floor(trust)));

/** True if slot `i` lies from `from` to `to` (both slots). */
function within(beisl: Beisl, from: string, to: string, i: number): boolean {
  const q = quartersOf(beisl.slots[i] ?? '00:00');
  return i >= 0 && i < beisl.slots.length && q >= quartersOf(from) && q <= quartersOf(to);
}

/** Figures sitting at their seat at slot `i`, in the order of `present`. */
export function seatedAt(ev: BeislEvening, beisl: Beisl, i: number): BeislEvening['present'] {
  return ev.present.filter((p) => within(beisl, p.from, p.to, i));
}

/** Figures (with a hat) whose hat hangs at the coat rack at slot `i`. */
export function hatsAt(content: Content, ev: BeislEvening, beisl: Beisl, i: number): string[] {
  const out: string[] = [];
  for (const p of ev.present) {
    if (!figureOf(content, p.figure)?.hat || out.includes(p.figure)) continue;
    if (within(beisl, p.hatFrom ?? p.from, p.hatTo ?? p.to, i)) out.push(p.figure);
  }
  return out;
}

/** A hat of a figure with `listens` hangs at slot `i` (SPEC 3, `listening`). */
export const listeningAt = (content: Content, ev: BeislEvening, beisl: Beisl, i: number): boolean =>
  hatsAt(content, ev, beisl, i).some((f) => figureOf(content, f)?.listens === true);

/** First slot not before `end + commute` (quarter hours), or null: too late for the Beisl (SPEC 3, Ankunft). */
export function arrivalAt(beisl: Beisl, end: number): number | null {
  const i = beisl.slots.findIndex((s) => quartersOf(s) >= end + beisl.commute);
  return i < 0 ? null : i;
}

/** Slot of arrival after the day (index), or null without Beisl or when it is too late. */
export function arrivalSlot(content: Content, state: EveningGameState, day = state.day): number | null {
  const beisl = beislOf(content, day);
  if (!beisl || !eveningOf(content, day)?.beisl) return null;
  return arrivalAt(beisl, clockOf(content, state, day));
}

/** „Ausgeschlafen“ (SPEC 3, `startRested`): the day before had an evening and Daniel went home. */
export function restedOn(content: Content, state: Pick<EveningGameState, 'evenings'>, day: number): boolean {
  const prev = previousDay(content, day);
  return prev !== null && eveningOf(content, prev) !== undefined && state.evenings?.[prev]?.choice === 'home';
}

/** Hangover (SPEC 3, `hangoverTime`): Daniel had the fifth Achterl the evening before. */
export function hangoverOn(content: Content, state: EveningGameState, day: number): boolean {
  const prev = previousDay(content, day);
  if (prev === null || state.evenings?.[prev]?.choice !== 'beisl') return false;
  return replayEvening(content, state, prev)?.fifth ?? false;
}

// ---------- Texts and conditions inside an evening ----------

/** Local values of the evening for the conditions `slot`, `listening`, `loose` and the running ones. */
interface Local {
  slot: string;
  listening: boolean;
  loose: boolean;
  standing: Standing;
}

/** Game state as of the evening of `day`: later days do not change what happened that evening. */
function asOf(content: Content, state: EveningGameState, day: number): EveningGameState {
  const flags = new Set<string>();
  for (const [id, choice] of Object.entries(state.eventChoices)) {
    if (choice === null) continue;
    const card = eventCard(content, id);
    if (card && card.day <= day) for (const f of card.event.options[choice]?.sets ?? []) flags.add(f);
  }
  return {
    ...state,
    results: state.results.filter((r) => r.day <= day),
    late: state.late.filter((d) => d <= day),
    flags: state.flags.filter((f) => flags.has(f)),
  };
}

/** A condition inside an evening: the forms of every story event plus `slot`, `listening` and `loose` (SPEC 3). */
function holds(content: Content, state: EveningGameState, local: Local, cond: Condition | undefined): boolean {
  if (cond === undefined) return true;
  if ('slot' in cond) return local.slot === cond.slot;
  if ('listening' in cond) return local.listening === cond.listening;
  if ('loose' in cond) return local.loose === cond.loose;
  if ('not' in cond) return !holds(content, state, local, cond.not);
  if ('all' in cond) return cond.all.every((c) => holds(content, state, local, c));
  if ('any' in cond) return cond.any.some((c) => holds(content, state, local, c));
  return conditionMet(content, state, cond, local.standing);
}

/** The text of a node or a reply: the first variant whose condition holds (SPEC 3, Knoten). */
function pick(content: Content, state: EveningGameState, local: Local, v: VariantText | undefined): string | null {
  if (v === undefined) return null;
  if (typeof v === 'string') return v;
  return v.find((x) => holds(content, state, local, x.if))?.text ?? null;
}

/** An answer as shown with the loose tongue: text, mosaic and word of `loose` instead (SPEC 3, Antwort). */
function effective(a: TalkAnswer, loose: boolean): { text: string; leak?: string; mat?: string } {
  if (loose && a.loose) return { text: a.loose.text, leak: a.loose.leak ?? a.leak, mat: a.loose.mat ?? a.mat };
  return { text: a.text, leak: a.leak, mat: a.mat };
}

// ---------- Replay ----------

const copyStanding = (s: Standing): Standing => ({ trust: { ...s.trust }, leaks: [...s.leaks], breaches: s.breaches, hunches: [...s.hunches] });

interface Ctx {
  content: Content;
  state: EveningGameState;
  day: number;
  beisl: Beisl;
  ev: BeislEvening;
}

/** A talk (or the opening) as it runs. */
interface Running {
  talk: string | null;
  figure: string;
  nodes: Record<string, TalkNode>;
  slot: number;
  node: string;
  pre: string | null;
  ended: boolean;
  /** For an ended talk: what the dialog shows last. */
  end: DialogView | null;
  mood: Mood;
}

class Evening1 {
  standing: Standing;
  uses: SlotUse[];
  slot: number;
  drunk = 0;
  fifth = false;
  offered = false;
  talks: string[] = [];
  openingDone = false;
  running: Running | null = null;
  lastEnd: DialogView | null = null;
  left = false;
  words: MatWord[] = [];
  hunches: string[] = [];

  constructor(
    readonly c: Ctx,
    readonly arrival: number,
    before: Standing,
  ) {
    this.standing = copyStanding(before);
    this.slot = arrival;
    this.uses = c.beisl.slots.map((_, i) => (i < arrival ? { kind: 'work' } : null));
  }

  local(slot: number): Local {
    const { content, ev, beisl } = this.c;
    return { slot: beisl.slots[slot] ?? '', listening: listeningAt(content, ev, beisl, slot), loose: this.fifth, standing: this.standing };
  }

  word(word: string | undefined, rank: number): void {
    if (!word) return;
    const w = this.words.find((x) => x.word === word);
    if (w) w.rank = Math.max(w.rank, rank);
    else this.words.push({ word, rank });
  }

  hunch(id: string | undefined): void {
    if (!id || this.standing.hunches.includes(id)) return;
    this.standing.hunches.push(id);
    this.hunches.push(id);
  }

  /** Opens a node: follows `skip`, puts the word on the mat and the hunch into the hand. */
  enter(r: Running, id: string, pre: string | null): void {
    const { content, state } = this.c;
    const local = this.local(r.slot);
    const seen = new Set<string>();
    let node = r.nodes[id];
    while (node?.skip && node.skipTo && !seen.has(id) && holds(content, state, local, node.skip)) {
      seen.add(id);
      id = node.skipTo;
      node = r.nodes[id];
    }
    if (!node) {
      this.finish(r, null);
      return;
    }
    r.node = id;
    r.pre = pre;
    r.mood = node.mood ?? 'neutral';
    this.word(node.mat, node.hunch ? 2 : 1);
    this.hunch(node.hunch);
    if (!node.answers?.length) this.finish(r, { pre, text: pick(content, state, local, node.text), mood: r.mood });
  }

  finish(r: Running, end: { pre: string | null; text: string | null; mood: Mood } | null): void {
    r.ended = true;
    r.end = end ? { talk: r.talk, figure: r.figure, pre: end.pre, text: end.text, mood: end.mood, answers: [], ended: true } : null;
  }

  /** The answers of the current node that show now (SPEC 3, `if` and `loose`). */
  visible(r: Running): { index: number; answer: TalkAnswer }[] {
    const node = r.nodes[r.node];
    const local = this.local(r.slot);
    return (node?.answers ?? []).flatMap((answer, index) => (holds(this.c.content, this.c.state, local, answer.if) ? [{ index, answer }] : []));
  }

  /** Applies an answer by its index in the JSON list. False if it does not show now (the talk then counts as ended). */
  answer(r: Running, index: number): boolean {
    const shown = this.visible(r).find((x) => x.index === index);
    if (!shown || r.ended) return false;
    const a = shown.answer;
    const { content, state, day, beisl } = this.c;
    const local = this.local(r.slot);
    const eff = effective(a, this.fifth);
    if (a.trust) {
      const t = this.standing.trust[r.figure] ?? figureOf(content, r.figure)?.trust ?? 0;
      this.standing.trust[r.figure] = Math.max(0, Math.min(3, t + a.trust));
    }
    const counted = eff.leak !== undefined && local.listening;
    if (counted && !this.standing.leaks.some((l) => l.id === eff.leak)) this.standing.leaks.push({ id: eff.leak!, day, slot: beisl.slots[r.slot]! });
    this.word(eff.mat, counted ? 3 : 1);
    if (a.breach) this.standing.breaches++;
    if (a.fifth) this.fifth = true;
    this.hunch(a.hunch);
    const reply = pick(content, state, this.local(r.slot), a.reply);
    if (a.next) this.enter(r, a.next, reply);
    else this.finish(r, reply === null ? null : { pre: reply, text: null, mood: a.mood ?? r.mood });
    return true;
  }

  start(talk: string | null, figure: string, nodes: Record<string, TalkNode>, start: string): Running {
    const r: Running = { talk, figure, nodes, slot: this.slot, node: start, pre: null, ended: false, end: null, mood: 'neutral' };
    this.enter(r, start, null);
    return r;
  }

  /** Ends the running talk: a talk fills its slot (the opening does not). */
  close(r: Running): void {
    this.lastEnd = r.end;
    this.running = null;
    if (r.talk === null) this.openingDone = true;
    else this.slot++;
  }

  step(s: EveningStep): void {
    const { ev, beisl } = this.c;
    if (this.left) return;
    if ('opening' in s) {
      if (this.openingDone) return;
      const r = this.start(null, ev.opening.figure, ev.opening.nodes, ev.opening.start);
      const broken = s.opening.some((i) => r.ended || !this.answer(r, i));
      // Recorded only once the player acted on it: with no answer left, or an answer no longer in the content, it is over.
      if (broken || r.ended || !this.visible(r).length) this.close(r);
      else this.running = r;
      return;
    }
    if (!this.openingDone) this.openingDone = true;
    if (this.running) this.close(this.running);
    if ('fifth' in s) {
      if (this.offered || this.fifth || !beisl.fifth) return;
      this.offered = true;
      if (s.fifth === 'accept') this.fifth = true;
      return;
    }
    if ('left' in s) {
      this.left = true;
      return;
    }
    if (this.slot >= beisl.slots.length) return;
    if ('newspaper' in s) {
      this.uses[this.slot] = { kind: 'newspaper' };
      this.slot++;
      return;
    }
    const talk = ev.talks.find((t) => t.id === s.talk);
    if (!talk || !talkFree(this, talk) || this.glassesLeft() < 1) return;
    this.talks.push(talk.id);
    this.drunk++;
    this.uses[this.slot] = { kind: 'talk', talk: talk.id, figure: talk.figure };
    const r = this.start(talk.id, talk.figure, talk.nodes, talk.start);
    const broken = s.answers.some((i) => r.ended || !this.answer(r, i));
    // A talk whose node or answer is gone counts as ended (SPEC 9); so does Escape.
    if (broken || r.ended || s.escaped || !this.visible(r).length) this.close(r);
    else this.running = r;
  }

  /** The opening shows on arrival until it is answered or closed (it counts as shown: word and hunch). */
  ensureOpening(): this {
    if (!this.openingDone && !this.running && !this.left) {
      const o = this.c.ev.opening;
      this.running = this.start(null, o.figure, o.nodes, o.start);
    }
    return this;
  }

  glassesLeft(): number {
    return this.c.beisl.glasses + (this.fifth ? 1 : 0) - this.drunk;
  }

  dialog(r: Running | null): DialogView | null {
    if (!r) return null;
    if (r.ended) return r.end ?? { talk: r.talk, figure: r.figure, pre: null, text: null, mood: r.mood, answers: [], ended: true };
    const { content, state } = this.c;
    const local = this.local(r.slot);
    const node = r.nodes[r.node];
    return {
      talk: r.talk,
      figure: r.figure,
      pre: r.pre,
      text: node ? pick(content, state, local, node.text) : null,
      mood: r.mood,
      answers: this.visible(r).map(({ index, answer }) => ({ index, tone: answer.tone, text: effective(answer, this.fifth).text })),
      ended: false,
    };
  }

  result(): EveningReplay {
    const n = this.c.beisl.slots.length;
    const over = this.openingDone && this.running === null && (this.left || this.slot >= n);
    // Highest rank first, then the order of the evening; shown in the order of the evening (SPEC 3, Bierdeckel).
    const keep = this.words
      .map((w, i) => ({ ...w, i }))
      .sort((a, b) => b.rank - a.rank || a.i - b.i)
      .slice(0, 4)
      .sort((a, b) => a.i - b.i)
      .map((w) => w.word);
    return {
      day: this.c.day,
      arrival: this.arrival,
      slot: Math.min(this.slot, n),
      uses: this.uses,
      drunk: this.drunk,
      fifth: this.fifth,
      offered: this.offered,
      talks: this.talks,
      openingDone: this.openingDone,
      dialog: this.dialog(this.running),
      lastEnd: this.lastEnd,
      left: this.left,
      over,
      mat: keep,
      hunches: this.hunches,
      standing: this.standing,
    };
  }
}

/** A talk is free at the current slot: its time, not begun, its figure there, `maxTalks` not reached (SPEC 4.5a). */
function talkFree(e: Evening1, talk: Talk): boolean {
  const { ev, beisl } = e.c;
  if (e.talks.includes(talk.id)) return false;
  if (ev.maxTalks !== undefined && e.talks.length >= ev.maxTalks) return false;
  if (!within(beisl, talk.from, talk.to, e.slot)) return false;
  return seatedAt(ev, beisl, e.slot).some((p) => p.figure === talk.figure);
}

/**
 * Replays every evening up to `upTo` (inclusive) in the order of the days, with
 * trust, mosaic, breaches and hunches carried from one to the next.
 */
function replayUpTo(content: Content, state: EveningGameState, upTo: number): { standing: Standing; byDay: Map<number, EveningReplay> } {
  let standing: Standing = { trust: startTrust(content), leaks: [], breaches: 0, hunches: [] };
  const byDay = new Map<number, EveningReplay>();
  const days = Object.keys(state.evenings ?? {})
    .map(Number)
    .filter((d) => d <= upTo)
    .sort((a, b) => a - b);
  for (const day of days) {
    const rec = state.evenings![day]!;
    if (rec.choice !== 'beisl') continue;
    const ev = eveningOf(content, day)?.beisl;
    const beisl = beislOf(content, day);
    if (!ev || !beisl) continue;
    const arrival = arrivalSlot(content, state, day);
    if (arrival === null) continue;
    const e = new Evening1({ content, state: asOf(content, state, day), day, beisl, ev }, arrival, standing);
    for (const s of rec.steps ?? []) e.step(s);
    const r = e.ensureOpening().result();
    byDay.set(day, r);
    standing = r.standing;
  }
  return { standing, byDay };
}

const memo = new WeakMap<Content, WeakMap<object, WeakMap<object, Map<number, ReturnType<typeof replayUpTo>>>>>();

/** Cached per content, evenings and results: both are replaced, never changed, by every action. */
function replayCached(content: Content, state: EveningGameState, upTo: number): ReturnType<typeof replayUpTo> {
  if (!state.evenings) return replayUpTo(content, state, upTo);
  let a = memo.get(content);
  if (!a) memo.set(content, (a = new WeakMap()));
  let b = a.get(state.evenings);
  if (!b) a.set(state.evenings, (b = new WeakMap()));
  let c = b.get(state.results);
  if (!c) b.set(state.results, (c = new Map()));
  let r = c.get(upTo);
  if (!r) c.set(upTo, (r = replayUpTo(content, state, upTo)));
  return r;
}

/** The evening of `day` in the Beisl as it stands, or null without one. */
export function replayEvening(content: Content, state: EveningGameState, day = state.day): EveningReplay | null {
  return replayCached(content, state, day).byDay.get(day) ?? null;
}

/** Trust, mosaic, breaches and hunches after every evening so far. */
export function standing(content: Content, state: EveningGameState): Standing {
  return replayCached(content, state, Number.POSITIVE_INFINITY).standing;
}

// ---------- Actions inside an evening ----------

/** What a click on a figure in the room does (SPEC 4.5a). */
export type FigureClick = { kind: 'talk'; talk: string } | { kind: 'offer' } | { kind: 'noGlass' } | { kind: 'busy'; text: string | null };

/** Talk with this figure free at the current slot, if any. */
export function freeTalk(content: Content, state: EveningGameState, figure: string): Talk | null {
  const e = live(content, state);
  if (!e || e.running || !e.openingDone) return null;
  return e.c.ev.talks.find((t) => t.figure === figure && talkFree(e, t)) ?? null;
}

/** The evening of the current day replayed as an object to act on. */
function live(content: Content, state: EveningGameState): Evening1 | null {
  const rec = state.evenings?.[state.day];
  const ev = eveningOf(content, state.day)?.beisl;
  const beisl = beislOf(content, state.day);
  if (rec?.choice !== 'beisl' || !ev || !beisl) return null;
  const arrival = arrivalSlot(content, state, state.day);
  if (arrival === null) return null;
  const before = replayCached(content, state, (previousDay(content, state.day) ?? 0)).standing;
  const e = new Evening1({ content, state: asOf(content, state, state.day), day: state.day, beisl, ev }, arrival, before);
  for (const s of rec.steps ?? []) e.step(s);
  return e.ensureOpening();
}

export function clickFigure(content: Content, state: EveningGameState, figure: string): FigureClick {
  const e = live(content, state);
  const talk = freeTalk(content, state, figure);
  if (!e || !talk || e.running) return { kind: 'busy', text: figureOf(content, figure)?.busy ?? null };
  if (e.glassesLeft() >= 1) return { kind: 'talk', talk: talk.id };
  if (e.c.beisl.fifth && !e.offered && !e.fifth) return { kind: 'offer' };
  return { kind: 'noGlass' };
}

/** Appends a step to the evening of the current day. */
export function withStep<S extends EveningGameState>(state: S, step: EveningStep): S {
  const rec = state.evenings?.[state.day];
  if (rec?.choice !== 'beisl') return state;
  return { ...state, evenings: { ...state.evenings, [state.day]: { ...rec, steps: [...(rec.steps ?? []), step] } } };
}

/** Replaces the last step (the running talk or opening). */
function withLast<S extends EveningGameState>(state: S, step: EveningStep): S {
  const rec = state.evenings![state.day]!;
  const steps = [...(rec.steps ?? [])];
  steps[steps.length - 1] = step;
  return { ...state, evenings: { ...state.evenings, [state.day]: { ...rec, steps } } };
}

/** Chooses an answer of the running dialog by its index in the JSON list. */
export function answerDialog<S extends EveningGameState>(content: Content, state: S, index: number): S {
  const e = live(content, state);
  if (!e) return state;
  const steps = state.evenings![state.day]!.steps ?? [];
  if (!e.openingDone) {
    const r = e.running;
    if (!r || r.ended || !e.visible(r).some((x) => x.index === index)) return state;
    const last = steps.at(-1);
    return last && 'opening' in last ? withLast(state, { opening: [...last.opening, index] }) : withStep(state, { opening: [index] });
  }
  const last = steps.at(-1);
  if (!e.running || !last || !('talk' in last) || !e.visible(e.running).some((x) => x.index === index)) return state;
  return withLast(state, { ...last, answers: [...last.answers, index] });
}

/** Closes the opening when its node has no answers (`ui.beisl.endTalk`). */
export function closeOpening<S extends EveningGameState>(content: Content, state: S): S {
  const e = live(content, state);
  if (!e || e.openingDone) return state;
  const r = e.running;
  if (r && e.visible(r).length && !r.ended) return state;
  return withStep(state, { opening: [] });
}

/** Escape ends the running talk; its slot is used (SPEC 4.5a). The opening cannot be escaped. */
export function escapeTalk<S extends EveningGameState>(content: Content, state: S): S {
  const e = live(content, state);
  const last = state.evenings?.[state.day]?.steps?.at(-1);
  if (!e?.running || e.running.talk === null || !last || !('talk' in last)) return state;
  return withLast(state, { ...last, escaped: true });
}

/** Begins the talk: costs an Achterl and fills the slot. */
export function beginTalk<S extends EveningGameState>(content: Content, state: S, figure: string): S {
  const click = clickFigure(content, state, figure);
  return click.kind === 'talk' ? withStep(state, { talk: click.talk, answers: [] }) : state;
}

/** Answer to the offer of the fifth Achterl; on accept the talk with `figure` begins at once. */
export function answerFifth<S extends EveningGameState>(content: Content, state: S, accept: boolean, figure: string): S {
  if (clickFigure(content, state, figure).kind !== 'offer') return state;
  const next = withStep(state, { fifth: accept ? 'accept' : 'decline' });
  return accept ? beginTalk(content, next, figure) : next;
}

/** Fills the slot with the newspaper at the bar, without an Achterl. */
export function readNewspaper<S extends EveningGameState>(content: Content, state: S): S {
  const r = replayEvening(content, state);
  if (!r || r.over || r.dialog) return state;
  return withStep(state, { newspaper: true });
}

/** Daniel goes upstairs: the slots left are lost. */
export function leaveBeisl<S extends EveningGameState>(content: Content, state: S): S {
  const r = replayEvening(content, state);
  if (!r || r.over || r.dialog) return state;
  return withStep(state, { left: true });
}

/** Figures in the room at the current slot, with the talk free with each. */
export interface RoomFigure {
  figure: Figure;
  seat: BeislEvening['present'][number]['seat'];
  free: boolean;
  /** A talk with this figure was had this evening. */
  done: boolean;
}

export function roomAt(content: Content, state: EveningGameState): { figures: RoomFigure[]; hats: Figure[]; listening: boolean } | null {
  const r = replayEvening(content, state);
  const ev = eveningOf(content, state.day)?.beisl;
  const beisl = beislOf(content, state.day);
  if (!r || !ev || !beisl) return null;
  const i = Math.min(r.slot, beisl.slots.length - 1);
  const shown = r.over ? [] : seatedAt(ev, beisl, i);
  const figures = shown.flatMap((p) => {
    const figure = figureOf(content, p.figure);
    if (!figure) return [];
    const done = r.talks.some((id) => ev.talks.find((t) => t.id === id)?.figure === p.figure);
    return [{ figure, seat: p.seat, free: freeTalk(content, state, p.figure) !== null, done }];
  });
  const hats = hatsAt(content, ev, beisl, i).flatMap((id) => figureOf(content, id) ?? []);
  return { figures, hats, listening: listeningAt(content, ev, beisl, i) };
}

/** Ticker line of a slot (SPEC 3, `ticker`). */
export function tickerAt(content: Content, day: number, slot: number): string | null {
  const beisl = beislOf(content, day);
  const at = beisl?.slots[slot];
  return eveningOf(content, day)?.beisl?.ticker?.find((x) => x.at === at)?.text ?? null;
}
