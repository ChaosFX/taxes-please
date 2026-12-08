import { readdirSync, readFileSync } from 'node:fs';
import { addMark, advanceDay, applyStamp, beginWork, chooseOption, decide, decidePosition, drawNext, enterAmount, errorsPerDay, fileCurrent, newGame, dayInfo, canGoToBeisl, chooseEvening, chooseEvent, dueDeskEvents, finishPrologue, nextMorning, pendingEventCard, settleEvening, showDeskEvent, type GameState } from '../../src/core/game';
import { answerDialog, leaveBeisl, replayEvening } from '../../src/core/evening';
import { join } from 'node:path';
import { getAkte, loadContentFiles, type ContentFile } from '../../src/core/loader';
import { correctAnswer } from '../../src/core/evaluate';
import type { Content } from '../../src/core/types';

/** The real content (owned by the chat); only for content checks. */
export const LIVE_DIR = join(__dirname, '..', '..', 'content');
/** Frozen copy for the mechanics (tests/fixtures/README.md). */
export const FIXTURE_DIR = join(__dirname, '..', 'fixtures', 'content');

/** The act files of `dir` (default the fixture), unvalidated. */
export function rawContentFiles(dir = FIXTURE_DIR): ContentFile[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== 'ui.json' && f !== 'kalender.json')
    .sort()
    .map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name), 'utf8')) as unknown }));
}

/** The fixture content, validated: the base of every mechanics test. */
export function fixtureContent(): Content {
  return loadContentFiles(rawContentFiles());
}

/** The real content in content/, validated: only for content checks. */
export function liveContent(): Content {
  return loadContentFiles(rawContentFiles(LIVE_DIR));
}

export function clone<T>(v: T): T {
  return structuredClone(v);
}

export class MemoryStore {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

/**
 * Past the prologue, if any, and to the desk (as the player would click). An
 * event card of the morning gets option `option` (default the first, SPEC 11).
 */
export function begin(content: Content, s: GameState, option = 0): GameState {
  s = finishPrologue(content, s);
  for (let card = pendingEventCard(content, s); card !== null; card = pendingEventCard(content, s)) s = chooseEvent(content, s, card, option);
  return beginWork(s, content);
}

/**
 * Closes every event due at the desk, in order (as the player would click
 * „Weiter“). An event card at the desk gets option `option` (default the first).
 */
export function settle(content: Content, s: GameState, option = 0): GameState {
  for (let due = dueDeskEvents(content, s); due.length; due = dueDeskEvents(content, s)) {
    const i = due[0]!;
    s = dayInfo(content, s.day).storyEvents[i]!.type === 'event' ? chooseEvent(content, s, i, option) : showDeskEvent(content, s, i);
  }
  return s;
}

/**
 * From the summary to the next morning (SPEC 4.5a): an evening card gets
 * „Beisl“ when there is a slot (through the opening, then straight home, so
 * neither „ausgeschlafen“ nor hangover, like the content report), else „heim“.
 */
export function nextDay(content: Content, s: GameState): GameState {
  s = advanceDay(content, s);
  if (s.phase !== 'evening') return s;
  if (!canGoToBeisl(content, s)) return nextMorning(content, chooseEvening(content, s, 'home'));
  s = chooseEvening(content, s, 'beisl');
  for (let d = replayEvening(content, s)?.dialog; d && !d.ended && d.answers.length; d = replayEvening(content, s)?.dialog) s = answerDialog(content, s, d.answers[0]!.index);
  return nextMorning(content, settleEvening(content, leaveBeisl(content, s)));
}

/**
 * Plays `content` from the first morning to the end of the act with the right
 * answer to every Akte (evenings as in nextDay). Returns the errors per day.
 */
export function playPerfect(content: Content): { state: GameState; errors: Record<number, number> } {
  let s = newGame(content);
  for (let guard = 0; s.phase !== 'actEnd' && guard < 100; guard++) {
    s = begin(content, s);
    while (s.phase === 'desk') {
      s = drawNext(s);
      const a = correctAnswer(getAkte(content, s.current!.akteId));
      for (const [pid, v] of Object.entries(a.positions)) s = decidePosition(s, pid, v);
      if (a.option) s = chooseOption(s, a.option);
      for (const [id, v] of Object.entries(a.decisions ?? {})) s = decide(s, id, v);
      for (const [id, v] of Object.entries(a.amounts ?? {})) s = enterAmount(s, id, v);
      for (const m of a.marks ?? []) s = addMark(content, s, m);
      if (a.stamp) s = applyStamp(content, s, a.stamp, a.inquiry);
      s = settle(content, fileCurrent(content, s));
    }
    if (s.phase === 'summary') s = nextDay(content, s);
  }
  return { state: s, errors: errorsPerDay(content, s) };
}
