import { isAnswered } from './board';
import type { BoardState } from './board';
import { hangoverOn, restedOn, standing as eveningStanding, type Evenings, type Standing } from './evening';
import { FOLLOW_UP_SUFFIX, getAkte } from './loader';
import type { CaseResult, Condition, Content, Metagame, StoryEvent } from './types';

/*
 * Metagame „Dienst und Zuhause“, first stage (SPEC 3, Metagame; SPEC 4, 4b to 4e).
 * Time is counted in quarter hours. Every number comes from the content: the
 * code knows no hour of the day, no figure and no text.
 */

/** Sums of the effects of event cards (SPEC 9). Not shown in this version. */
export interface Meters {
  rating: number;
  gerri: number;
  home: number;
}

export const EMPTY_METERS: Meters = { rating: 0, gerri: 0, home: 0 };

/** An Akte left in the inbox at „Gehen“, with the day it first came (SPEC 4e, 9). */
export interface BacklogEntry {
  akteId: string;
  day: number;
}

export type ClosingAnswer = 'overtime' | 'home';

/** What the metagame reads from the game state. */
export interface MetaState {
  day: number;
  results: readonly CaseResult[];
  flags: readonly string[];
  eventChoices: Readonly<Record<string, number | null>>;
  late: readonly number[];
  backlog: readonly BacklogEntry[];
  board: BoardState;
  /** Ab 0.9.0; missing in states built by older tests: no evening yet. */
  evenings?: Evenings;
}

/** What the clock of a day reads from the game state. */
export type ClockState = Pick<MetaState, 'day' | 'results' | 'eventChoices' | 'backlog'> & Partial<Pick<MetaState, 'evenings' | 'flags' | 'late' | 'board'>>;

/** The metagame of the act file the day belongs to. */
export function metagameFor(content: Content, day: number): Metagame {
  const m = content.metagames?.find((x) => x.days.includes(day)) ?? content.metagames?.[0];
  if (!m) throw new Error(`Tag ${day}: kein metagame im Inhalt`);
  return m.metagame;
}

/** `HH:MM` to quarter hours since midnight. */
export const quartersOf = (hhmm: string): number => (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))) / 15;

/** Quarter hours since midnight as `H:MM` (formatting, not text: SPEC 7.9). */
export function formatClock(quarters: number): string {
  const minutes = quarters * 15;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Day of the content whose stack holds the case. */
function scheduledDay(content: Content, caseId: string): number | undefined {
  return content.days.find((d) => d.cases.includes(caseId))?.day;
}

/**
 * Quarter hours an Akte takes (SPEC 3, Metagame): `Case.time`, else
 * `Day.caseTime` of the day it first came, else `clock.caseTime`; for a
 * follow-up `followUp.time`, else `clock.followUpTime`. Plus, when the
 * Ergänzungsersuchen was stamped, `ergaenzungTime` if the Akte has an open
 * point in the data (it needs one), else `unnecessaryErgaenzungTime` (ab 0.9.0,
 * without it `ergaenzungTime`).
 */
export function akteTime(content: Content, akteId: string, onDay: number, stamp?: string, originDay?: number): number {
  const clock = metagameFor(content, onDay).clock;
  const isFollow = akteId.endsWith(FOLLOW_UP_SUFFIX);
  const caseId = isFollow ? akteId.slice(0, -FOLLOW_UP_SUFFIX.length) : akteId;
  const k = content.cases.find((x) => x.id === caseId);
  let base: number;
  if (isFollow) base = k?.followUp?.time ?? clock.followUpTime;
  else {
    const from = originDay ?? scheduledDay(content, caseId) ?? onDay;
    base = k?.time ?? content.days.find((d) => d.day === from)?.caseTime ?? clock.caseTime;
  }
  if (stamp !== 'ergaenzung') return base;
  let needed = true;
  try {
    needed = getAkte(content, akteId).correctStamp === 'ergaenzung';
  } catch {
    /* an Akte no longer in the content: as a needed one */
  }
  return base + (needed ? clock.ergaenzungTime : (clock.unnecessaryErgaenzungTime ?? clock.ergaenzungTime));
}

/** Event card with this id and the day it belongs to. */
export function eventCard(content: Content, id: string): { day: number; index: number; event: Extract<StoryEvent, { type: 'event' }> } | null {
  for (const d of content.days) {
    const index = d.storyEvents.findIndex((e) => e.type === 'event' && e.id === id);
    if (index >= 0) return { day: d.day, index, event: d.storyEvents[index] as Extract<StoryEvent, { type: 'event' }> };
  }
  return null;
}

/** Start of the day (SPEC 4.2, 4b): `clock.startRested` after an evening at home, else `clock.start`. */
export function startOf(content: Content, state: Pick<ClockState, 'evenings'>, day: number): number {
  const clock = metagameFor(content, day).clock;
  return quartersOf(clock.startRested !== undefined && restedOn(content, state, day) ? clock.startRested : clock.start);
}

/**
 * The clock of a day in quarter hours since midnight (SPEC 4b): the start
 * (`clock.start`, ausgeschlafen `clock.startRested`) plus every Akte filed that
 * day plus the time of the event cards chosen that day, plus `hangoverTime` for
 * the first Akte after the fifth Achterl. Codex, zoom, calculator, calendar and
 * pinboard never move it.
 */
export function clockOf(content: Content, state: ClockState, day = state.day): number {
  const clock = metagameFor(content, day).clock;
  let q = startOf(content, state, day);
  const filed = state.results.filter((r) => r.day === day);
  if (filed.length && clock.hangoverTime && hangoverOn(content, withDefaults(state), day)) q += clock.hangoverTime;
  for (const r of state.results) {
    if (r.day !== day) continue;
    // A backlog Akte filed today keeps the time of the day it first came (SPEC 3).
    q += akteTime(content, r.akteId, day, r.answer.stamp, r.from);
  }
  for (const [id, choice] of Object.entries(state.eventChoices)) {
    if (choice === null) continue;
    const card = eventCard(content, id);
    if (card?.day === day) q -= card.event.options[choice]?.effects.time ?? 0;
  }
  return q;
}

/**
 * Time of the event cards with `at: "end"` chosen on `day`, in quarter hours.
 * It moves the end of the day and the arrival in the Beisl but never makes
 * Daniel late (SPEC 4d, ab 0.9.2).
 */
export function endEventTime(content: Content, state: Pick<ClockState, 'eventChoices'>, day: number): number {
  let q = 0;
  for (const [id, choice] of Object.entries(state.eventChoices)) {
    if (choice === null) continue;
    const card = eventCard(content, id);
    if (card?.day === day && card.event.at === 'end') q -= card.event.options[choice]?.effects.time ?? 0;
  }
  return q;
}

/** The clock when the stack ran empty: without the event cards at the end of the day (SPEC 4d, ab 0.9.2). */
export const clockAtStackEnd = (content: Content, state: ClockState, day = state.day): number => clockOf(content, state, day) - endEventTime(content, state, day);

/** The parts of the state the evening reads, with empty defaults for states built without them. */
function withDefaults(state: ClockState) {
  return { ...state, flags: state.flags ?? [], late: state.late ?? [], board: state.board ?? { placed: {}, pinned: [], seenClues: [], seenAnswers: [], misses: 0 } };
}

/** `clock.leave` of the day, in quarter hours since midnight. */
export const leaveOf = (content: Content, day: number): number => quartersOf(metagameFor(content, day).clock.leave);

/** True once the clock of the day stands at `clock.leave` or later. */
export const pastLeave = (content: Content, state: ClockState): boolean => clockOf(content, state) >= leaveOf(content, state.day);

/** What a condition reads from the game state. */
export type ConditionState = Pick<MetaState, 'results' | 'flags' | 'late' | 'board'> & Partial<Pick<MetaState, 'evenings' | 'eventChoices' | 'backlog' | 'day'>>;

/**
 * True if the condition of a story event holds now (SPEC 3, Bedingungen).
 * Without condition always. `trust`, `leak` and `hunch` read the evenings so
 * far, or `now` inside an evening. `slot`, `listening` and `loose` hold only
 * inside an evening (`evening.ts`); here they never hold.
 */
export function conditionMet(content: Content, state: ConditionState, cond: Condition | undefined, now?: Standing): boolean {
  if (cond === undefined) return true;
  const st = (): Standing =>
    now ?? eveningStanding(content, { day: state.day ?? Number.POSITIVE_INFINITY, eventChoices: state.eventChoices ?? {}, backlog: state.backlog ?? [], ...state });
  if ('trust' in cond) return (st().trust[cond.trust[0]] ?? content.figures?.find((f) => f.id === cond.trust[0])?.trust ?? 0) >= cond.trust[1];
  if ('leak' in cond) return st().leaks.some((l) => l.id === cond.leak);
  if ('hunch' in cond) return st().hunches.includes(cond.hunch);
  if ('evening' in cond) return state.evenings?.[cond.evening]?.choice === 'beisl';
  if ('errors' in cond) return errorsBetween(state.results, cond.errors.days) <= cond.errors.max;
  if ('slot' in cond || 'listening' in cond || 'loose' in cond) return false;
  if ('flag' in cond) return state.flags.includes(cond.flag);
  if ('stamp' in cond) return state.results.some((r) => r.akteId === cond.case && r.answer.stamp === cond.stamp);
  if ('answered' in cond) {
    const q = content.days.flatMap((d) => d.questions ?? []).find((x) => x.id === cond.answered);
    return q !== undefined && isAnswered(state.board, q);
  }
  if ('late' in cond) return state.late.includes(cond.late);
  if ('not' in cond) return !conditionMet(content, state, cond.not, now);
  if ('all' in cond) return cond.all.every((c) => conditionMet(content, state, c, now));
  return cond.any.some((c) => conditionMet(content, state, c, now));
}

/**
 * Errors of the day summaries of days `from` to `to` (SPEC 3, `errors`): an
 * Akte counts on the day it was filed (a backlog Akte too), today with the
 * Akten filed so far.
 */
export function errorsBetween(results: readonly CaseResult[], [from, to]: readonly [number, number]): number {
  return results.reduce((n, r) => (r.day >= from && r.day <= to ? n + r.errors.length : n), 0);
}

/** True if a story event appears given its condition. */
export const eventMet = (content: Content, state: ConditionState, e: StoryEvent): boolean =>
  conditionMet(content, state, 'condition' in e ? e.condition : undefined);

/** The day before `day` in the content, if any. */
export function previousDay(content: Content, day: number): number | null {
  const earlier = content.days.map((d) => d.day).filter((d) => d < day);
  return earlier.length ? Math.max(...earlier) : null;
}

/** `metagame.home.lateNote` if the day before `day` ended late (SPEC 4.2). */
export function lateNoteFor(content: Content, state: Pick<MetaState, 'late'>, day: number): Extract<StoryEvent, { type: 'note' }> | null {
  const prev = previousDay(content, day);
  if (prev === null || !state.late.includes(prev)) return null;
  return metagameFor(content, day).home?.lateNote ?? null;
}

/**
 * Light level 0 (morning) to 2 (night) at the clock `quarters` of `day`
 * (SPEC 3, `light`; SPEC 7.10): linear between two points of `metagame.light`,
 * the first point's level before it, the last point's after it, always 0
 * without `light`. The code knows no hour of dusk: the curve is content.
 */
export function lightLevel(content: Content, quarters: number, day?: number): number {
  const light = (day === undefined ? content.metagames?.[0]?.metagame : metagameFor(content, day))?.light;
  if (!light?.length) return 0;
  const points = light.map(([t, level]) => [quartersOf(t), level] as const);
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (quarters <= first[0]) return first[1];
  if (quarters >= last[0]) return last[1];
  for (let i = 1; i < points.length; i++) {
    const [q1, l1] = points[i]!;
    if (quarters > q1) continue;
    const [q0, l0] = points[i - 1]!;
    return l0 + ((l1 - l0) * (quarters - q0)) / (q1 - q0);
  }
  return last[1];
}

/** Light level of the current day at its clock (SPEC 7.10): only the clock moves it. */
export const lightOf = (content: Content, state: ClockState): number =>
  lightLevel(content, clockOf(content, state), state.day);
