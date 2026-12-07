import { correctAnswer } from './evaluate';
import { answerDialog, arrivalSlot, beislOf, eveningOf, leaveBeisl, replayEvening } from './evening';
import {
  advanceDay,
  canGoToBeisl,
  chooseEvening,
  nextMorning,
  settleEvening,
  applyStamp,
  beginWork,
  chooseEvent,
  closingDue,
  continueAfterAct,
  dayInfo,
  drawNext,
  dueDeskEvents,
  fileCurrent,
  finishPrologue,
  newGame,
  pendingEventCard,
  showDeskEvent,
  stayLate,
  type GameState,
} from './game';
import { getAkte } from './loader';
import { clockOf, leaveOf, lightLevel, previousDay } from './metagame';
import type { Content } from './types';

/*
 * When a day ends if every Akte is solved correctly (SPEC 10.5, SPEC 11):
 * follow-ups after a right Ergänzungsersuchen count, there is no backlog
 * (at closing time Daniel stays). For the content report and its unit test.
 */

export interface DayEnd {
  day: number;
  /** Clock at the end of the day, quarter hours since midnight. */
  end: number;
  /** True if the day ends after `clock.leave`. */
  late: boolean;
  /** Light level at the end of the day (SPEC 7.10, 10.5). */
  light: number;
  /** Ab 0.9.0, for a day with `evening.beisl`: slot of arrival in the Beisl (`HH:MM`), or null when it is too late. */
  arrival?: string | null;
}

export interface DayEndReport extends DayEnd {
  /** For a day with event cards: the end with each option of the first card (the rest of the day as usual). */
  options?: DayEnd[];
  /** Ab 0.9.0, when the day before had an evening: the day „ausgeschlafen“ (Daniel went home the evening before). */
  rested?: DayEnd;
}

/** Plays the desk of the current day to its summary, everything right, every event card with `option`. */
function playDesk(content: Content, s: GameState, option: number): GameState {
  for (let guard = 0; s.phase === 'desk' && guard < 1000; guard++) {
    const due = dueDeskEvents(content, s)[0];
    if (due !== undefined) {
      s = dayInfo(content, s.day).storyEvents[due]!.type === 'event' ? chooseEvent(content, s, due, option) : showDeskEvent(content, s, due);
      continue;
    }
    if (closingDue(content, s)) {
      s = stayLate(content, s);
      continue;
    }
    s = drawNext(s, content);
    const a = correctAnswer(getAkte(content, s.current!.akteId));
    s = { ...s, current: { ...s.current!, answer: { ...a, stamp: undefined } } };
    s = fileCurrent(content, applyStamp(content, s, a.stamp!, a.inquiry));
  }
  return s;
}

/** From the day card (or prologue) to the summary of the day. */
function playDay(content: Content, s: GameState, option: number): GameState {
  s = finishPrologue(content, s);
  for (let card = pendingEventCard(content, s); card !== null; card = pendingEventCard(content, s)) s = chooseEvent(content, s, card, option);
  return playDesk(content, beginWork(s, content), option);
}

const endOf = (content: Content, s: GameState): DayEnd => {
  const end = clockOf(content, s);
  const out: DayEnd = { day: s.day, end, late: end > leaveOf(content, s.day), light: lightLevel(content, end, s.day) };
  if (eveningOf(content, s.day)?.beisl) {
    const i = arrivalSlot(content, s);
    out.arrival = i === null ? null : (beislOf(content, s.day)?.slots[i] ?? null);
  }
  return out;
};

/**
 * The evening after the summary (SPEC 10.5): Beisl if there is a slot left,
 * through the opening and straight home, so without the fifth Achterl; else home.
 */
function playEvening(content: Content, s: GameState): GameState {
  if (s.phase !== 'evening') return s;
  if (!canGoToBeisl(content, s)) return nextMorning(content, chooseEvening(content, s, 'home'));
  s = chooseEvening(content, s, 'beisl');
  for (let guard = 0; guard < 100; guard++) {
    const d = replayEvening(content, s)?.dialog;
    if (!d || d.ended || !d.answers.length) break;
    s = answerDialog(content, s, d.answers[0]!.index);
  }
  s = settleEvening(content, leaveBeisl(content, s));
  return nextMorning(content, s);
}

/**
 * Day ends of the whole content, played with the first option of every event
 * card. Days with an event card also list the end with each of its options.
 */
export function dayEnds(content: Content): DayEndReport[] {
  const out: DayEndReport[] = [];
  let s = newGame(content);
  for (let guard = 0; guard < 1000; guard++) {
    const hasCard = dayInfo(content, s.day).storyEvents.some((e) => e.type === 'event');
    const start = s;
    s = playDay(content, s, 0);
    const report: DayEndReport = endOf(content, s);
    if (hasCard) {
      const card = dayInfo(content, s.day).storyEvents.find((e) => e.type === 'event');
      report.options = (card?.type === 'event' ? card.options : []).map((_, i) => endOf(content, playDay(content, start, i)));
    }
    const prev = previousDay(content, start.day);
    if (prev !== null && start.evenings[prev]?.choice === 'beisl') {
      const home: GameState = { ...start, evenings: { ...start.evenings, [prev]: { choice: 'home' } } };
      report.rested = endOf(content, playDay(content, home, 0));
    }
    out.push(report);
    const next = playEvening(content, advanceDay(content, s));
    s = next.phase === 'actEnd' ? continueAfterAct(content, next) : next;
    if (s.phase === 'actEnd' || s.day === report.day) break;
  }
  return out;
}
