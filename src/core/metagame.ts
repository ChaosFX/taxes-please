import { isAnswered } from './board';
import type { BoardState } from './board';
import { FOLLOW_UP_SUFFIX } from './loader';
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
}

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
 * follow-up `followUp.time`, else `clock.followUpTime`. Plus `ergaenzungTime`
 * when the Ergänzungsersuchen was stamped, right or wrong.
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
  return base + (stamp === 'ergaenzung' ? clock.ergaenzungTime : 0);
}

/** Event card with this id and the day it belongs to. */
export function eventCard(content: Content, id: string): { day: number; index: number; event: Extract<StoryEvent, { type: 'event' }> } | null {
  for (const d of content.days) {
    const index = d.storyEvents.findIndex((e) => e.type === 'event' && e.id === id);
    if (index >= 0) return { day: d.day, index, event: d.storyEvents[index] as Extract<StoryEvent, { type: 'event' }> };
  }
  return null;
}

/**
 * The clock of a day in quarter hours since midnight (SPEC 4b): `clock.start`
 * plus every Akte filed that day plus the time of the event cards chosen that
 * day. Codex, zoom, calculator, calendar and pinboard never move it.
 */
export function clockOf(content: Content, state: Pick<MetaState, 'day' | 'results' | 'eventChoices' | 'backlog'>, day = state.day): number {
  const clock = metagameFor(content, day).clock;
  let q = quartersOf(clock.start);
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

/** `clock.leave` of the day, in quarter hours since midnight. */
export const leaveOf = (content: Content, day: number): number => quartersOf(metagameFor(content, day).clock.leave);

/** True once the clock of the day stands at `clock.leave` or later. */
export const pastLeave = (content: Content, state: Pick<MetaState, 'day' | 'results' | 'eventChoices' | 'backlog'>): boolean => clockOf(content, state) >= leaveOf(content, state.day);

/** True if the condition of a story event holds now (SPEC 3, Bedingungen). Without condition always. */
export function conditionMet(content: Content, state: Pick<MetaState, 'results' | 'flags' | 'late' | 'board'>, cond: Condition | undefined): boolean {
  if (cond === undefined) return true;
  if ('flag' in cond) return state.flags.includes(cond.flag);
  if ('stamp' in cond) return state.results.some((r) => r.akteId === cond.case && r.answer.stamp === cond.stamp);
  if ('answered' in cond) {
    const q = content.days.flatMap((d) => d.questions ?? []).find((x) => x.id === cond.answered);
    return q !== undefined && isAnswered(state.board, q);
  }
  if ('late' in cond) return state.late.includes(cond.late);
  if ('not' in cond) return !conditionMet(content, state, cond.not);
  if ('all' in cond) return cond.all.every((c) => conditionMet(content, state, c));
  return cond.any.some((c) => conditionMet(content, state, c));
}

/** True if a story event appears given its condition. */
export const eventMet = (content: Content, state: Pick<MetaState, 'results' | 'flags' | 'late' | 'board'>, e: StoryEvent): boolean =>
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
export const lightOf = (content: Content, state: Pick<MetaState, 'day' | 'results' | 'eventChoices' | 'backlog'>): number =>
  lightLevel(content, clockOf(content, state), state.day);
