import * as board from './board';
import { EMPTY_BOARD, type BoardState, type ClueRef } from './board';
import { DEFAULT_CODEX, type CodexProgress } from './codex';
import { samePair, evaluate } from './evaluate';
import { arrivalSlot, beislOf, eveningOf, replayEvening, standing, type Evenings } from './evening';
import { getAkte } from './loader';
import {
  EMPTY_METERS,
  eventMet,
  lateNoteFor,
  leaveOf,
  pastLeave,
  clockAtStackEnd,
  type BacklogEntry,
  type ClosingAnswer,
  type Meters,
} from './metagame';
import { answersCase, atStart, isDeskEvent, momentOf } from './timeline';
import type { Answer, CaseResult, Content, Day, Mark, PlayerVerdict, Settings, Stamp, StoryEvent, Tool } from './types';

/**
 * `prologue`: the screens before the first day of an act (SPEC 4.1a). `actEnd`:
 * the end screen of an act („Ende von Akt {act}“, SPEC 4.8). Ab 0.9.0 after the
 * summary of a day with `evening`: `evening` (the card: Beisl or home),
 * `home` (the evening at home), `beisl` (the room) and `mat` (the beer mat).
 */
export type Phase = 'prologue' | 'intro' | 'desk' | 'summary' | 'evening' | 'home' | 'beisl' | 'mat' | 'actEnd';

export interface PendingFollowUp {
  akteId: string;
  day: number;
}

/** Save format. 1 is the prototype (0.2, days 1 to 4); 2 adds tools and act ends. */
export const STATE_VERSION = 2;

export interface GameState {
  version: typeof STATE_VERSION;
  day: number;
  phase: Phase;
  /** Akten still on the stack today, in order. */
  queue: string[];
  /** Akte on the desk with the player's current input. */
  current: { akteId: string; answer: Answer } | null;
  results: CaseResult[];
  pendingFollowUps: PendingFollowUp[];
  /** Tools unlocked so far (`unlock` events), in order. */
  tools: Tool[];
  /** Act shown on the end screen while `phase` is `actEnd`. */
  act?: number;
  settings: Settings;
  /** Reading progress in the codex (SPEC 6.7, 9). Saves without it get DEFAULT_CODEX. */
  codex: CodexProgress;
  /** What the player did at the pinboard (SPEC 9). Saves without it get an empty board. */
  board: BoardState;
  /** Acts whose prologue has been seen (SPEC 9). */
  prologueSeen: number[];
  /** Per day the positions (in `storyEvents`) of the events with `at` already shown (SPEC 9). */
  eventsShown: Record<number, number[]>;
  /** Flags set by event cards (SPEC 9, Metagame). */
  flags: string[];
  /** Sums of the effects of event cards; not shown in this version. */
  meters: Meters;
  /** Per event card id the index of the option chosen; `null`: skipped (an old save past the day card). */
  eventChoices: Record<string, number | null>;
  /** Days on which Daniel was late. */
  late: number[];
  /** Akten left in the inbox at „Gehen“, in order, with the day they first came (SPEC 4e). */
  backlog: BacklogEntry[];
  /** The day whose question at closing time is answered, with the answer. */
  closingAsked: { day: number; answer: ClosingAnswer } | null;
  /** Per day the evening chosen and its steps (SPEC 9, ab 0.9.0). */
  evenings: Evenings;
}

export const DEFAULT_SETTINGS: Settings = { effects: 'voll', volume: 0.7, music: 0.5 };

/** Metagame part of a new game (and of an old save, SPEC 9). */
export const EMPTY_META: Pick<GameState, 'flags' | 'meters' | 'eventChoices' | 'late' | 'backlog' | 'closingAsked' | 'evenings'> = {
  flags: [],
  meters: { ...EMPTY_METERS },
  eventChoices: {},
  late: [],
  backlog: [],
  closingAsked: null,
  evenings: {},
};

/** The day as defined in the content. Every playable day is in the content. */
export function dayInfo(content: Content, day: number): Day {
  const defined = content.days.find((d) => d.day === day);
  if (!defined) throw new Error(`Tag ${day} fehlt im Inhalt`);
  return defined;
}

/** Stack of a day: the backlog on top, then follow-ups, then the day's Akten in content order (SPEC 4.6, 4e). */
export function planDay(content: Content, day: number, pending: PendingFollowUp[], backlog: readonly BacklogEntry[] = []): string[] {
  const regular = content.days.find((d) => d.day === day)?.cases ?? [];
  const out: string[] = [];
  for (const id of [...backlog.map((b) => b.akteId), ...pending.filter((p) => p.day === day).map((p) => p.akteId), ...regular]) if (!out.includes(id)) out.push(id);
  return out;
}

/** Next day in the content after `after`, or null at the end. Days with an empty stack are still played. */
export function nextPlayableDay(content: Content, after: number): number | null {
  const candidates = content.days.map((d) => d.day).filter((d) => d > after);
  return candidates.length ? Math.min(...candidates) : null;
}

/** Tools unlocked before `day` and at the start of `day` (an unlock later that day comes when it is shown). */
export function toolsUntil(content: Content, day: number): Tool[] {
  const out: Tool[] = [];
  for (const d of [...content.days].sort((a, b) => a.day - b.day)) {
    if (d.day > day) break;
    for (const e of d.storyEvents) if (e.type === 'unlock' && (d.day < day || atStart(e)) && !out.includes(e.feature)) out.push(e.feature);
  }
  return out;
}

/** The prologue that comes before `day` (the first day of its act), if any (SPEC 4.1a). */
export function prologueBefore(content: Content, day: number) {
  return content.prologues?.find((p) => p.firstDay === day) ?? null;
}

export function startDay(content: Content, state: GameState, day: number): GameState {
  const tools = [...state.tools];
  for (const e of dayInfo(content, day).storyEvents) if (e.type === 'unlock' && atStart(e) && !tools.includes(e.feature)) tools.push(e.feature);
  const { act: _act, ...rest } = state;
  const prologue = prologueBefore(content, day);
  return {
    ...rest,
    day,
    phase: prologue && !state.prologueSeen.includes(prologue.act) ? 'prologue' : 'intro',
    queue: planDay(content, day, state.pendingFollowUps, state.backlog),
    current: null,
    pendingFollowUps: state.pendingFollowUps.filter((p) => p.day !== day),
    tools,
  };
}

export function newGame(content: Content, settings: Settings = DEFAULT_SETTINGS): GameState {
  const first = Math.min(...content.days.map((d) => d.day));
  const empty: GameState = {
    version: STATE_VERSION,
    day: first,
    phase: 'intro',
    queue: [],
    current: null,
    results: [],
    pendingFollowUps: [],
    tools: [],
    settings,
    codex: { ...DEFAULT_CODEX },
    board: EMPTY_BOARD,
    prologueSeen: [],
    eventsShown: {},
    ...EMPTY_META,
  };
  return startDay(content, empty, first);
}

/** The prologue has been seen (or skipped): on to the day card (SPEC 4.1a). */
export function finishPrologue(content: Content, state: GameState): GameState {
  if (state.phase !== 'prologue') return state;
  const act = prologueBefore(content, state.day)?.act;
  return { ...state, phase: 'intro', prologueSeen: act === undefined || state.prologueSeen.includes(act) ? state.prologueSeen : [...state.prologueSeen, act] };
}

/**
 * After every step at the desk (SPEC 4.4a, 4.5, 4d): events that are due but
 * whose condition does not hold count as done; with the stack done and nothing
 * due the summary follows, and a day that ends after `clock.leave` without
 * „Gehen“ is a late day.
 */
export function settleDesk(content: Content, state: GameState): GameState {
  if (state.phase !== 'desk') return state;
  const unmet = dueAtDesk(content, state).filter((i) => !eventMet(content, state, dayInfo(content, state.day).storyEvents[i]!));
  let next = unmet.length ? { ...state, eventsShown: { ...state.eventsShown, [state.day]: [...(state.eventsShown[state.day] ?? []), ...unmet] } } : state;
  const done = next.queue.length === 0 && !next.current && dueDeskEvents(content, next).length === 0;
  if (!done) return next;
  next = { ...next, phase: 'summary' };
  const leftOnTime = next.closingAsked?.day === next.day && next.closingAsked.answer === 'home';
  if (!leftOnTime && clockAtStackEnd(content, next) > leaveOf(content, next.day) && !next.late.includes(next.day)) next = { ...next, late: [...next.late, next.day] };
  return next;
}

/** Leaves the day intro and goes to the desk. An event card of the morning must be chosen first (SPEC 4c). */
export function beginWork(state: GameState, content?: Content): GameState {
  if (state.phase !== 'intro') return state;
  if (content && pendingEventCard(content, state) !== null) return state;
  const desk: GameState = { ...state, phase: 'desk' };
  if (!content) return state.queue.length > 0 || state.current ? desk : { ...state, phase: 'summary' };
  return settleDesk(content, desk);
}

/** Due at the desk by moment alone, before looking at conditions. */
function dueAtDesk(content: Content, state: GameState): number[] {
  if (state.phase !== 'desk') return [];
  const shown = state.eventsShown[state.day] ?? [];
  const filed = resultsOfDay(state, state.day).map((r) => r.akteId);
  const done = state.queue.length === 0 && state.current === null;
  const out: number[] = [];
  dayInfo(content, state.day).storyEvents.forEach((e, i) => {
    if (!isDeskEvent(e) || shown.includes(i)) return;
    if (e.type === 'event' && e.id in state.eventChoices) return;
    const m = momentOf(e);
    if (done || (typeof m === 'object' && filed.some((id) => answersCase(id, m.case)))) out.push(i);
  });
  return out;
}

/**
 * Events of today that are due at the desk now and not yet shown, by position in
 * `storyEvents`, in JSON order (SPEC 4.4a, 4.5): one with `at: { case }` once
 * that Akte (or its follow-up) of today lies in the outbox; when the stack is
 * done (or after „Gehen“), those with `at: "end"` and those whose Akte did not
 * come today. Only events whose condition holds (SPEC 3, Bedingungen).
 */
export function dueDeskEvents(content: Content, state: GameState): number[] {
  const events = state.phase === 'desk' ? dayInfo(content, state.day).storyEvents : [];
  return dueAtDesk(content, state).filter((i) => eventMet(content, state, events[i]!));
}

/**
 * An event at the desk has been shown (closed by the player). An unlock takes
 * effect only now. Once nothing is due and the stack is done, the summary follows.
 * An event card is closed by `chooseEvent`.
 */
export function showDeskEvent(content: Content, state: GameState, index: number): GameState {
  if (!dueDeskEvents(content, state).includes(index)) return state;
  const e = dayInfo(content, state.day).storyEvents[index]!;
  if (e.type === 'event') return state;
  const tools = e.type === 'unlock' && !state.tools.includes(e.feature) ? [...state.tools, e.feature] : state.tools;
  const next: GameState = { ...state, tools, eventsShown: { ...state.eventsShown, [state.day]: [...(state.eventsShown[state.day] ?? []), index] } };
  return settleDesk(content, next);
}

// ---------- Event cards, closing time, backlog (SPEC 4b to 4e) ----------

export type EventCard = Extract<StoryEvent, { type: 'event' }>;

/** One item on the day card: `index` in `storyEvents`, or `null` for `metagame.home.lateNote`. */
export interface IntroItem {
  index: number | null;
  event: StoryEvent;
}

/**
 * What the day card shows (SPEC 4.2): `lateNote` after a late day, then the
 * events of the morning whose condition holds, in order. It stops after an
 * event card not chosen yet: the rest comes after the choice (SPEC 4c).
 */
export function introItems(content: Content, state: GameState): IntroItem[] {
  const out: IntroItem[] = [];
  const note = lateNoteFor(content, state, state.day);
  if (note) out.push({ index: null, event: note });
  const events = dayInfo(content, state.day).storyEvents;
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    if (!atStart(e) || !eventMet(content, state, e)) continue;
    out.push({ index: i, event: e });
    if (e.type === 'event' && !(e.id in state.eventChoices)) break;
  }
  return out;
}

export type Note = Extract<StoryEvent, { type: 'note' }>;

/** What is tucked in at the edge of the pad (SPEC 7.9): the latest home note, or the beer mat of the last evening in the Beisl. */
export type Keepsake = { kind: 'note'; note: Note } | { kind: 'mat'; day: number };

/**
 * The home card (SPEC 7.9): the latest note with `keep: "home"` shown so far,
 * `metagame.home.lateNote` included, or from 0.9.0 the beer mat of an evening
 * in the Beisl: it takes the place the next morning, a later home note takes it
 * back. Null before the first one.
 */
export function keepsake(content: Content, state: GameState): Keepsake | null {
  let out: Keepsake | null = null;
  const note = (n: Note | null) => {
    if (n) out = { kind: 'note', note: n };
  };
  const isHome = (e: StoryEvent): e is Note => e.type === 'note' && e.keep === 'home' && eventMet(content, state, e);
  for (const d of [...content.days].sort((a, b) => a.day - b.day)) {
    if (d.day > state.day || (d.day === state.day && state.phase === 'prologue')) break;
    note(lateNoteFor(content, state, d.day));
    for (const e of d.storyEvents) if (atStart(e) && isHome(e)) note(e);
    for (const i of state.eventsShown[d.day] ?? []) {
      const e = d.storyEvents[i];
      if (e && isHome(e)) note(e);
    }
    if (d.day < state.day && state.evenings[d.day]?.choice === 'beisl') out = { kind: 'mat', day: d.day };
  }
  return out;
}

/** The home note of the home card, if a note is there (not the beer mat). */
export function homeNote(content: Content, state: GameState): Note | null {
  const k = keepsake(content, state);
  return k?.kind === 'note' ? k.note : null;
}

/** The beer mat of an evening in the Beisl (SPEC 3, Bierdeckel): Achterl, words, note. */
export interface BeerMat {
  day: number;
  drunk: number;
  words: string[];
  note?: string;
  noteFrom?: string;
}

export function beerMat(content: Content, state: GameState, day: number): BeerMat | null {
  const r = replayEvening(content, state, day);
  if (!r) return null;
  const mat = eveningOf(content, day)?.beisl?.mat;
  // Every Achterl Daniel got: the talks, plus the fifth once accepted or given, at most `glasses` + 1 (SPEC 3, ab 0.9.1).
  const glasses = beislOf(content, day)?.glasses ?? r.drunk;
  const drunk = Math.min(r.drunk + (r.fifth ? 1 : 0), glasses + 1);
  return { day, drunk, words: r.mat, note: mat?.note, noteFrom: mat?.noteFrom };
}

/** The event card of the morning waiting for a choice, by position in `storyEvents`. */
export function pendingEventCard(content: Content, state: GameState): number | null {
  if (state.phase !== 'intro') return null;
  const last = introItems(content, state).at(-1);
  return last && last.index !== null && last.event.type === 'event' && !(last.event.id in state.eventChoices) ? last.index : null;
}

/**
 * The player chooses an option of an event card (SPEC 4c): final. Sets the
 * flags, adds the effects to `meters`, and the clock moves by `effects.time`.
 * A card of the morning only on the day card, one with `at` only when due at the desk.
 */
export function chooseEvent(content: Content, state: GameState, index: number, option: number): GameState {
  const e = dayInfo(content, state.day).storyEvents[index];
  if (e?.type !== 'event' || e.id in state.eventChoices) return state;
  const o = e.options[option];
  if (!o) return state;
  const atDesk = state.phase === 'desk' && dueDeskEvents(content, state).includes(index);
  if (!atDesk && pendingEventCard(content, state) !== index) return state;
  const next: GameState = {
    ...state,
    eventChoices: { ...state.eventChoices, [e.id]: option },
    flags: [...state.flags, ...o.sets.filter((f) => !state.flags.includes(f))],
    meters: { rating: state.meters.rating + o.effects.rating, gerri: state.meters.gerri + o.effects.gerri, home: state.meters.home + o.effects.home },
    eventsShown: atDesk ? { ...state.eventsShown, [state.day]: [...(state.eventsShown[state.day] ?? []), index] } : state.eventsShown,
  };
  return atDesk ? settleDesk(content, next) : next;
}

/**
 * The question at closing time is due (SPEC 4d): an Akte of today lies in the
 * outbox, the clock stands at `clock.leave` or later, Akten are left in the
 * inbox, no event is open, and it has not been asked today.
 */
export function closingDue(content: Content, state: GameState): boolean {
  if (state.phase !== 'desk' || state.current || state.queue.length === 0) return false;
  if (state.closingAsked?.day === state.day) return false;
  if (resultsOfDay(state, state.day).length === 0 || dueDeskEvents(content, state).length > 0) return false;
  return pastLeave(content, state);
}

/** „Bleiben“: the day goes on, Daniel is late today. */
export function stayLate(content: Content, state: GameState): GameState {
  if (!closingDue(content, state)) return state;
  return { ...state, closingAsked: { day: state.day, answer: 'overtime' }, late: state.late.includes(state.day) ? state.late : [...state.late, state.day] };
}

/** „Gehen“: every Akte in the inbox becomes backlog; then the events at the end and the summary. On time. */
export function goHome(content: Content, state: GameState): GameState {
  if (!closingDue(content, state)) return state;
  const known = new Map(state.backlog.map((b) => [b.akteId, b.day]));
  const backlog = state.queue.map((akteId) => ({ akteId, day: known.get(akteId) ?? state.day }));
  return settleDesk(content, { ...state, queue: [], backlog, closingAsked: { day: state.day, answer: 'home' } });
}

/** Takes the next Akte from the stack. Only possible when the desk is empty and nothing waits for the player. */
export function drawNext(state: GameState, content?: Content): GameState {
  if (state.phase !== 'desk' || state.current || state.queue.length === 0) return state;
  if (content && (dueDeskEvents(content, state).length > 0 || closingDue(content, state))) return state;
  const [akteId, ...rest] = state.queue as [string, ...string[]];
  return { ...state, queue: rest, current: { akteId, answer: { positions: {} } } };
}

type Editable = GameState & { current: NonNullable<GameState['current']> };

function editable(state: GameState): state is Editable {
  return state.phase === 'desk' && state.current !== null && state.current.answer.stamp === undefined;
}

function withAnswer(state: Editable, patch: Partial<Answer>): GameState {
  return { ...state, current: { ...state.current, answer: { ...state.current.answer, ...patch } } };
}

/** Sets or clears (`undefined`) the verdict on a position. Locked once stamped. */
export function decidePosition(state: GameState, positionId: string, verdict: PlayerVerdict | undefined): GameState {
  if (!editable(state)) return state;
  const positions = { ...state.current.answer.positions, [positionId]: verdict };
  if (verdict === undefined) delete positions[positionId];
  return withAnswer(state, { positions });
}

export function chooseOption(state: GameState, option: string | undefined): GameState {
  if (!editable(state)) return state;
  return withAnswer(state, { option });
}

/** Sets or clears (`undefined`) the chosen option of a decision in an `entscheidungen` Akte. */
export function decide(state: GameState, decisionId: string, value: string | undefined): GameState {
  if (!editable(state)) return state;
  const decisions = { ...state.current.answer.decisions };
  if (value === undefined) delete decisions[decisionId];
  else decisions[decisionId] = value;
  return withAnswer(state, { decisions });
}

/** Stores the amount as typed; an empty field removes it. Parsing happens in the evaluation. */
export function enterAmount(state: GameState, decisionId: string, raw: string): GameState {
  if (!editable(state)) return state;
  const amounts = { ...state.current.answer.amounts };
  if (raw.trim() === '') delete amounts[decisionId];
  else amounts[decisionId] = raw;
  return withAnswer(state, { amounts });
}

/**
 * Marks two lines in two different papers of the Akte on the desk as a
 * discrepancy. The order of the two lines does not matter, and marking a pair
 * that is already there changes nothing: pairs go only with `removeMark`
 * (SPEC 4). Before 0.5.3 the same pair toggled off again, so a pair chosen a
 * second time in the other order was lost.
 */
export function addMark(content: Content, state: GameState, mark: Mark): GameState {
  if (!editable(state)) return state;
  if (mark.a.document === mark.b.document) return state;
  const akte = getAkte(content, state.current.akteId);
  const exists = (r: Mark['a']) => akte.documents.some((d) => d.title === r.document && d.lines.some(([l]) => l === r.line));
  if (!exists(mark.a) || !exists(mark.b)) return state;
  const marks = state.current.answer.marks ?? [];
  if (marks.some((m) => samePair(m, mark))) return state;
  return withAnswer(state, { marks: [...marks, mark] });
}

/** A line chosen in the Gegenüberstellung: the first one waits for its partner in another paper. */
export interface PendingLine {
  doc: number;
  line: string;
}

/**
 * One click on a line in the Gegenüberstellung (SPEC 4). The first click
 * chooses a line; a click on the chosen line takes it back; a click on another
 * line of the same paper moves the choice there; a click in another paper
 * makes the pair. The order of the two clicks does not matter.
 */
export function pickLine(pending: PendingLine | null, pick: PendingLine): { pending: PendingLine | null; pair: [PendingLine, PendingLine] | null } {
  if (!pending) return { pending: pick, pair: null };
  if (pending.doc === pick.doc) return { pending: pending.line === pick.line ? null : pick, pair: null };
  return { pending: null, pair: [pending, pick] };
}

/** The Gegenüberstellung opens with the stamp „Ergänzungsersuchen“ from `unlock: marking` on (SPEC 4). */
export const canMark = (state: GameState): boolean => state.tools.includes('marking');

export function removeMark(state: GameState, index: number): GameState {
  if (!editable(state)) return state;
  return withAnswer(state, { marks: (state.current.answer.marks ?? []).filter((_, j) => j !== index) });
}

export function clearMarks(state: GameState): GameState {
  if (!editable(state)) return state;
  return withAnswer(state, { marks: [] });
}

/** True if stamping `stamp` on the Akte on the desk first needs the choice of a question (SPEC 4.4). */
export function needsInquiry(content: Content, state: GameState, stamp: Stamp): boolean {
  if (stamp !== 'ergaenzung' || !state.current) return false;
  const akte = getAkte(content, state.current.akteId);
  return akte.kind.type === 'entscheidungen' && akte.kind.inquiry !== undefined;
}

/**
 * Stamps the current Akte. A stamp is final. Only stamps available today are
 * accepted. An Ergänzungsersuchen on an Akte with `inquiry` needs the id of one
 * of its questions; without it nothing happens.
 */
export function applyStamp(content: Content, state: GameState, stamp: Stamp, inquiry?: string): GameState {
  if (!editable(state)) return state;
  if (!dayInfo(content, state.day).stamps.includes(stamp)) return state;
  if (needsInquiry(content, state, stamp)) {
    const akte = getAkte(content, state.current.akteId);
    const options = akte.kind.type === 'entscheidungen' ? (akte.kind.inquiry?.options ?? []) : [];
    if (!options.some((o) => o.id === inquiry)) return state;
    return withAnswer(state, { stamp, inquiry });
  }
  return withAnswer(state, { stamp });
}

/** Puts the stamped Akte into the outbox, evaluates it and schedules a follow-up if earned. */
export function fileCurrent(content: Content, state: GameState): GameState {
  const cur = state.current;
  if (state.phase !== 'desk' || !cur || cur.answer.stamp === undefined) return state;
  const akte = getAkte(content, cur.akteId);
  const from = state.backlog.find((b) => b.akteId === cur.akteId)?.day;
  const result: CaseResult = { akteId: cur.akteId, day: state.day, answer: cur.answer, errors: evaluate(akte, cur.answer), ...(from !== undefined && from !== state.day ? { from } : {}) };

  let pendingFollowUps = state.pendingFollowUps;
  const source = content.cases.find((k) => k.id === akte.sourceCaseId);
  // The follow-up comes after every Ergänzungsersuchen, also after a wrong question (SPEC 4.6),
  // on its day, but at the earliest on the day after filing (an Akte from the backlog, SPEC 4e).
  if (!akte.isFollowUp && source?.followUp && cur.answer.stamp === 'ergaenzung') {
    const day = source.followUp.arrivesOnDay > state.day ? source.followUp.arrivesOnDay : (nextPlayableDay(content, state.day) ?? state.day + 1);
    pendingFollowUps = [...pendingFollowUps, { akteId: `${source.id}/folge`, day }];
  }

  const backlog = state.backlog.filter((b) => b.akteId !== cur.akteId);
  const next: GameState = { ...state, current: null, results: [...state.results, result], pendingFollowUps, backlog, phase: 'desk' };
  return settleDesk(content, next);
}

/** Act whose end screen follows the summary of `day`, if any. */
export function actEndingOn(content: Content, day: number): number | null {
  for (const e of dayInfo(content, day).storyEvents) if (e.type === 'actSummary') return e.act;
  return null;
}

/**
 * From the day summary to the next day. A day with `evening` first shows the
 * evening card (SPEC 4.5a). After a day with `actSummary` the end screen of the
 * act comes first. Without a next day the game ends on an act screen (the act
 * of the content when the day names none).
 */
export function advanceDay(content: Content, state: GameState): GameState {
  if (state.phase !== 'summary') return state;
  if (eveningOf(content, state.day) && !state.evenings[state.day]) return { ...state, phase: 'evening' };
  return afterEvening(content, state);
}

/** The next day, or the end screen of the act (SPEC 4.8). */
function afterEvening(content: Content, state: GameState): GameState {
  const act = actEndingOn(content, state.day);
  const next = nextPlayableDay(content, state.day);
  if (act !== null || next === null) return { ...state, phase: 'actEnd', act: act ?? content.meta.akt };
  return startDay(content, state, next);
}

// ---------- Evening (SPEC 4.5a, 7.11) ----------

/** The Beisl is open after today: an evening with `beisl` and a slot left after the way home. */
export const canGoToBeisl = (content: Content, state: GameState): boolean => arrivalSlot(content, state) !== null;

/** The choice on the evening card: final. „Beisl“ only when there is a slot left. */
export function chooseEvening(content: Content, state: GameState, choice: 'beisl' | 'home'): GameState {
  if (state.phase !== 'evening' || state.evenings[state.day]) return state;
  if (choice === 'beisl' && !canGoToBeisl(content, state)) return state;
  return {
    ...state,
    phase: choice === 'beisl' ? 'beisl' : 'home',
    evenings: { ...state.evenings, [state.day]: choice === 'beisl' ? { choice, steps: [] } : { choice } },
  };
}

/** The evening in the Beisl is over (no slot left, or Daniel went upstairs): on to the beer mat. */
export function settleEvening(content: Content, state: GameState): GameState {
  if (state.phase !== 'beisl') return state;
  return replayEvening(content, state)?.over ? { ...state, phase: 'mat' } : state;
}

/** „Zum nächsten Morgen“ after the evening at home or the beer mat. */
export function nextMorning(content: Content, state: GameState): GameState {
  if (state.phase !== 'home' && state.phase !== 'mat') return state;
  return afterEvening(content, state);
}

/** Context of the pinboard with the hunches from the Beisl (SPEC 7.6). */
export function gameBoard(content: Content, state: GameState): board.BoardContext {
  return { ...board.boardContext(state), hunches: standing(content, state).hunches };
}

/** From an act's end screen to the next day; stays there if there is none. */
export function continueAfterAct(content: Content, state: GameState): GameState {
  if (state.phase !== 'actEnd') return state;
  const next = nextPlayableDay(content, state.day);
  return next === null ? state : startDay(content, state, next);
}

export function resultsOfDay(state: GameState, day: number): CaseResult[] {
  return state.results.filter((r) => r.day === day);
}

export function errorsOfDay(state: GameState, day: number): number {
  return resultsOfDay(state, day).reduce((n, r) => n + r.errors.length, 0);
}

/** Errors for every content day up to the current one, including days with an empty stack. */
export function errorsPerDay(content: Content, state: GameState): Record<number, number> {
  const out: Record<number, number> = {};
  for (const d of content.days) if (d.day <= state.day) out[d.day] = errorsOfDay(state, d.day);
  return out;
}

/** True when the day's errors reach `texts.warning.minErrors`. */
export function needsReprimand(content: Content, state: GameState, day: number): boolean {
  return errorsOfDay(state, day) >= content.texts.warning.minErrors;
}

/** Remembers the rule read last when the codex closes (empty: the register). */
export function rememberCodexPlace(state: GameState, lastRuleId: string): GameState {
  if (state.codex.lastRuleId === lastRuleId) return state;
  return { ...state, codex: { ...state.codex, lastRuleId } };
}

/** Today's delivery has been seen; `seenDay` never goes back. */
export function markDeliverySeen(state: GameState, day: number): GameState {
  if (state.codex.seenDay >= day) return state;
  return { ...state, codex: { ...state.codex, seenDay: day } };
}

// ---------- Pinboard (SPEC 4, 7.6) ----------

/** The pinboard is on the desk from `unlock: pinboard` on. */
export const hasPinboard = (state: GameState): boolean => state.tools.includes('pinboard');

/** Needle on the lines and carbon copies: with the pinboard and a question that needs pinning (SPEC 7.6). */
export const hasNeedles = (content: Content, state: GameState): boolean => hasPinboard(state) && board.needlesActive(content, gameBoard(content, state));

/** Pins a place into the hand. Only with the pinboard on the desk. */
export function pinClue(content: Content, state: GameState, ref: ClueRef): { state: GameState; result: board.PinResult } {
  if (!hasNeedles(content, state)) return { state, result: 'invalid' };
  const r = board.pin(content, gameBoard(content, state), ref);
  return { state: r.board === state.board ? state : { ...state, board: r.board }, result: r.result };
}

/** Lays a card from the hand on a question. Never touches errors or results (SPEC 5). */
export function placeClue(content: Content, state: GameState, key: string, questionId: string): { state: GameState; result: board.PlaceResult } {
  if (!hasPinboard(state)) return { state, result: 'invalid' };
  const r = board.place(content, gameBoard(content, state), key, questionId);
  return { state: r.board === state.board ? state : { ...state, board: r.board }, result: r.result };
}

export function discardClue(state: GameState, key: string): GameState {
  const b = board.discard(board.boardContext(state), key);
  return b === state.board ? state : { ...state, board: b };
}

/** Everything in the hand and on the wall has been seen (the pinboard was open). */
export function seeBoard(content: Content, state: GameState): GameState {
  const b = board.markBoardSeen(content, gameBoard(content, state));
  return b === state.board ? state : { ...state, board: b };
}
