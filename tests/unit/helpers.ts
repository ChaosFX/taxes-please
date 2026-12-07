import { readdirSync, readFileSync } from 'node:fs';
import { advanceDay, beginWork, dayInfo, canGoToBeisl, chooseEvening, chooseEvent, dueDeskEvents, finishPrologue, nextMorning, pendingEventCard, settleEvening, showDeskEvent, type GameState } from '../../src/core/game';
import { answerDialog, leaveBeisl, replayEvening } from '../../src/core/evening';
import { join } from 'node:path';
import { loadContentFiles, type ContentFile } from '../../src/core/loader';
import type { Content } from '../../src/core/types';

const CONTENT_DIR = join(__dirname, '..', '..', 'content');

export function rawContentFiles(): ContentFile[] {
  return readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'ui.json' && f !== 'kalender.json')
    .sort()
    .map((name) => ({ name, data: JSON.parse(readFileSync(join(CONTENT_DIR, name), 'utf8')) as unknown }));
}

export function realContent(): Content {
  return loadContentFiles(rawContentFiles());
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
