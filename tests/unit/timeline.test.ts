import { describe, expect, it } from 'vitest';
import { correctAnswer } from '../../src/core/evaluate';
import {
  advanceDay,
  applyStamp,
  beginWork,
  drawNext,
  dueDeskEvents,
  fileCurrent,
  finishPrologue,
  newGame,
  showDeskEvent,
  toolsUntil,
  type GameState,
} from '../../src/core/game';
import { getAkte, loadContent } from '../../src/core/loader';
import { loadGame, saveGame } from '../../src/core/save';
import { MemoryStore, clone, nextDay, rawContentFiles, fixtureContent, settle } from './helpers';

const content = fixtureContent();

/**
 * Test content independent of the story texts: Akt I with day 10 of its own.
 * A dialog right after the follow-up 9-2, the drawer (moved from day 9) opens
 * at the end of the day with its two notes, then one more note and the act summary.
 */
function timelineContent() {
  const c = clone(rawContentFiles()[0]!.data) as any;
  const d9 = c.days.find((d: any) => d.day === 9);
  const d10 = c.days.find((d: any) => d.day === 10);
  const moved = d9.storyEvents.filter((e: any) => e.type === 'unlock' || e.keep === 'drawer');
  d9.storyEvents = d9.storyEvents.filter((e: any) => !moved.includes(e));
  const dialog = { ...d10.storyEvents.find((e: any) => e.type === 'dialog'), text: 'Nach der Folgeakte.', at: { case: '9-2' } };
  delete dialog.condition;
  d10.storyEvents = [
    dialog,
    ...moved.map((e: any) => ({ ...e, at: 'end' })),
    { type: 'note', from: 'Hausmeister', text: 'Licht aus.', at: 'end' },
    d10.storyEvents.find((e: any) => e.type === 'actSummary'),
  ];
  return loadContent(c);
}
const fixture = timelineContent();
const events10 = fixture.days.find((d) => d.day === 10)!.storyEvents;
const afterFollowUp = 0;
const atEnd = events10.flatMap((e, i) => ('at' in e && e.at === 'end' ? [i] : []));

/** Day 10 of the fixture at the desk with the given stack, every day before played. */
function day10(queue: string[]): GameState {
  const s = newGame(fixture);
  return { ...s, day: 10, phase: 'desk', queue, current: null, tools: toolsUntil(fixture, 10), prologueSeen: [1] };
}

/** Draws the top Akte, solves it correctly, stamps and files it. */
function solveTop(s: GameState, c = fixture): GameState {
  s = drawNext(s);
  const a = correctAnswer(getAkte(c, s.current!.akteId));
  s = { ...s, current: { ...s.current!, answer: { ...a, stamp: undefined } } };
  return fileCurrent(c, applyStamp(c, s, a.stamp!, a.inquiry));
}

describe('Vorspann (SPEC 4.1a)', () => {
  it('Neues Spiel beginnt mit dem Vorspann, danach Tag 1; gesehen bleibt gesehen', () => {
    const s = newGame(content);
    expect(s.phase).toBe('prologue');
    expect(beginWork(s)).toBe(s);
    const t = finishPrologue(content, s);
    expect(t).toMatchObject({ phase: 'intro', day: 1, prologueSeen: [1] });
    expect(finishPrologue(content, t)).toBe(t);
  });

  it('ohne Vorspann im Inhalt beginnt das Spiel mit der Tageskarte', () => {
    const c = clone(rawContentFiles()[0]!.data) as any;
    delete c.prologue;
    expect(newGame(loadContent(c)).phase).toBe('intro');
  });

  it('ein alter Spielstand ohne prologueSeen gilt nach Tag 1 als gesehen, ohne eventsShown als leer', () => {
    const store = new MemoryStore();
    const { prologueSeen: _p, eventsShown: _e, ...old } = { ...finishPrologue(content, newGame(content)), day: 3 };
    saveGame(store, old as GameState);
    expect(loadGame(store, content)).toMatchObject({ prologueSeen: [1], eventsShown: {} });
  });
});

describe('Ereignisse im Lauf des Tages (SPEC 4.4a, 4.5)', () => {
  it('Tag 10: ein Dialog gleich nach der Folgeakte 9-2, die Lade erst am Tagesende, dann die Auswertung', () => {
    let s = solveTop(day10(['9-2/folge', '10-1']));
    expect(s.phase).toBe('desk');
    expect(dueDeskEvents(fixture, s)).toEqual([afterFollowUp]);
    s = showDeskEvent(fixture, s, afterFollowUp);
    expect(dueDeskEvents(fixture, s)).toEqual([]);
    expect(s.tools).not.toContain('drawer');
    s = solveTop(s);
    // The stack is done, but the evening comes first.
    expect(s.phase).toBe('desk');
    expect(dueDeskEvents(fixture, s)).toEqual(atEnd);
    // Closing one that is already shown changes nothing.
    s = showDeskEvent(fixture, s, atEnd[0]!);
    expect(s.tools).toContain('drawer');
    expect(showDeskEvent(fixture, s, atEnd[0]!)).toBe(s);
    for (const i of atEnd.slice(1)) {
      expect(s.phase).toBe('desk');
      s = showDeskEvent(fixture, s, i);
    }
    expect(s.phase).toBe('summary');
    // Akt I 0.8.0: day 10 has an evening, after it the end of the act.
    expect(advanceDay(fixture, s).phase).toBe('evening');
    expect(nextDay(fixture, s).phase).toBe('actEnd');
  });

  it('ohne Folgeakte kommt der Dialog am Tagesende, vor den anderen', () => {
    const s = solveTop(day10(['10-1']));
    expect(dueDeskEvents(fixture, s)).toEqual([afterFollowUp, ...atEnd]);
  });

  it('Neuladen mitten am Tag zeigt nichts doppelt und verliert nichts', () => {
    const store = new MemoryStore();
    let s = solveTop(day10(['9-2/folge', '10-1']));
    // Reload before the dialog was closed: it is still due.
    saveGame(store, s);
    expect(dueDeskEvents(fixture, loadGame(store, fixture)!)).toEqual([afterFollowUp]);
    s = showDeskEvent(fixture, s, afterFollowUp);
    saveGame(store, s);
    s = loadGame(store, fixture)!;
    expect(dueDeskEvents(fixture, s)).toEqual([]);
    s = solveTop(s);
    s = showDeskEvent(fixture, s, atEnd[0]!);
    saveGame(store, s);
    s = loadGame(store, fixture)!;
    expect(dueDeskEvents(fixture, s)).toEqual(atEnd.slice(1));
    expect(s.tools).toContain('drawer');
  });

  it('beginWork mit leerem Stapel: erst die Ereignisse am Tisch, dann die Auswertung', () => {
    const s = { ...day10([]), phase: 'intro' as const };
    const t = beginWork(s, content);
    expect(t.phase).toBe('desk');
    expect(settle(fixture, t).phase).toBe('summary');
  });

  it('Werkzeuge: eine Freischaltung am Tagesende zählt erst am Folgetag in toolsUntil', () => {
    expect(toolsUntil(fixture, 10)).not.toContain('drawer');
    expect(toolsUntil(fixture, 11)).toContain('drawer');
    // Akt I 0.8.0: the drawer opens with the day card of day 9.
    expect(toolsUntil(content, 8)).not.toContain('drawer');
    expect(toolsUntil(content, 9)).toContain('drawer');
  });
});

describe('Der Code kennt keine Figur (SPEC 11)', () => {
  it('ein anderer Inhalt mit anderem Vorspann und anderen Zeitpunkten läuft ohne Codeänderung', () => {
    const c = clone(rawContentFiles()[0]!.data) as any;
    c.prologue = [{ text: 'Ein Leuchtturm. Niemand da.' }];
    const d2 = c.days.find((d: any) => d.day === 2);
    d2.storyEvents.push(
      { type: 'call', from: 'Frau Unbekannt', text: 'Ist dort das Amt?', at: { case: d2.cases[1] } },
      { type: 'newspaper', from: 'Abendblatt', headline: 'Sturm', text: 'Es stürmt.', at: 'end', clipping: { date: '1. Mai 1999', note: 'Merken!', noteFrom: 'Jemand' } },
      { type: 'note', from: 'Hausmeister', text: 'Licht aus.', at: 'end' },
    );
    const other = loadContent(c);
    let s = finishPrologue(other, newGame(other));
    expect(s.prologueSeen).toEqual([1]);
    s = nextDay(other, settle(other, (() => {
      let t = beginWork(s, other);
      while (t.phase === 'desk' && t.queue.length) t = settle(other, solveTop(t, other));
      return t;
    })()));
    expect(s.day).toBe(2);
    s = beginWork(s, other);
    s = solveTop(s, other);
    expect(dueDeskEvents(other, s)).toEqual([]);
    s = solveTop(s, other);
    const base = d2.storyEvents.length - 3;
    expect(dueDeskEvents(other, s)).toEqual([base]);
    s = showDeskEvent(other, s, base);
    while (s.queue.length) s = solveTop(s, other);
    expect(dueDeskEvents(other, s)).toEqual([base + 1, base + 2]);
    expect(settle(other, s).phase).toBe('summary');
  });
});
