import { describe, expect, it } from 'vitest';
import { correctAnswer } from '../../src/core/evaluate';
import {
  advanceDay,
  applyStamp,
  beerMat,
  beginWork,
  chooseEvening,
  closingDue,
  discardClue,
  drawNext,
  dueDeskEvents,
  fileCurrent,
  gameBoard,
  homeNote,
  keepsake,
  newGame,
  nextMorning,
  settleEvening,
  showDeskEvent,
  stayLate,
  type GameState,
} from '../../src/core/game';
import { hand } from '../../src/core/board';
import {
  answerDialog,
  answerFifth,
  arrivalSlot,
  beginTalk,
  clickFigure,
  closeOpening,
  escapeTalk,
  leaveBeisl,
  readNewspaper,
  replayEvening,
  roomAt,
  standing,
  tickerAt,
  trustStage,
} from '../../src/core/evening';
import { getAkte, loadContent } from '../../src/core/loader';
import { akteTime, clockOf, conditionMet, formatClock } from '../../src/core/metagame';
import { loadGame, saveGame } from '../../src/core/save';
import type { Content } from '../../src/core/types';
import { MemoryStore, begin, clone, rawContentFiles, fixtureContent } from './helpers';

const content = fixtureContent();
const raw = () => clone(rawContentFiles()[0]!.data) as any;

/** Draws the top Akte, solves it correctly (or with `stamp`) and files it. */
function solveTop(c: Content, s: GameState, stamp?: 'ergaenzung'): GameState {
  s = drawNext(s, c);
  const a = correctAnswer(getAkte(c, s.current!.akteId));
  s = { ...s, current: { ...s.current!, answer: { ...a, stamp: undefined } } };
  return fileCurrent(c, applyStamp(c, s, stamp ?? a.stamp!, a.inquiry));
}

/** Plays the desk to the summary, everything right; the first Akte with `firstStamp` if given. */
function work(c: Content, s: GameState, firstStamp?: 'ergaenzung'): GameState {
  let first = true;
  for (let n = 0; n < 100 && s.phase === 'desk'; n++) {
    for (let due = dueDeskEvents(c, s)[0]; due !== undefined; due = dueDeskEvents(c, s)[0]) s = showDeskEvent(c, s, due);
    if (s.phase !== 'desk') break;
    if (closingDue(c, s)) s = stayLate(c, s);
    s = solveTop(c, s, first ? firstStamp : undefined);
    first = false;
  }
  return s;
}

const opening = (c: Content, s: GameState) => {
  for (let d = replayEvening(c, s)?.dialog; d && d.talk === null && d.answers.length; d = replayEvening(c, s)?.dialog) s = answerDialog(c, s, d.answers[0]!.index);
  return s;
};

/** Evening of the current day: Beisl (opening, then home) or home. */
function evening(c: Content, s: GameState, choice: 'beisl' | 'home'): GameState {
  s = advanceDay(c, s);
  expect(s.phase).toBe('evening');
  s = chooseEvening(c, s, choice);
  if (choice === 'beisl') s = settleEvening(c, leaveBeisl(c, opening(c, s)));
  return nextMorning(c, s);
}

/** At the summary of `day`, every day before played right; evenings by `choices`. */
function summaryOf(day: number, choices: Record<number, 'beisl' | 'home'> = {}, c: Content = content): GameState {
  let s = begin(c, newGame(c));
  for (let guard = 0; guard < 20; guard++) {
    s = work(c, s);
    expect(s.phase).toBe('summary');
    if (s.day === day) return s;
    s = c.days.find((d) => d.day === s.day)?.evening ? evening(c, s, choices[s.day] ?? 'beisl') : advanceDay(c, s);
    s = begin(c, s);
  }
  throw new Error('nicht erreicht');
}


const T5 = { pepi: 't5-pepi-ruhig', schweiger: 't5-schweiger', pepiS: 't5-pepi-stammtisch', kr: 't5-schmaehtandler', kehr: 't5-kehrwisch' };

const day4 = summaryOf(4);
/** In the Beisl on day 5, after the opening; arrival 15:00 after an evening at home on day 4, else 16:00. */
function beisl5(rested = true): GameState {
  let s = rested ? summaryOf(5, { 4: 'home' }) : summaryOf(5, { 4: 'beisl' });
  s = chooseEvening(content, advanceDay(content, s), 'beisl');
  return opening(content, s);
}
const rested5 = beisl5(true);

/** One talk, answers by index in the JSON list. */
function talk(s: GameState, figure: string, ...answers: number[]): GameState {
  const before = s;
  s = beginTalk(content, s, figure);
  expect(s).not.toBe(before);
  for (const a of answers) {
    const next = answerDialog(content, s, a);
    expect(next, `Antwort ${a}`).not.toBe(s);
    s = next;
  }
  return s;
}
const r = (s: GameState) => replayEvening(content, s)!;
const slotTime = (s: GameState) => content.metagames![0]!.metagame.beisl!.slots[r(s).slot];

describe('Uhr ab 0.9.0 (SPEC 3, 4b)', () => {
  it('ein nötiges Ergänzungsersuchen kostet in Akt I nichts, ein unnötiges eine Viertelstunde', () => {
    const needed = content.cases.find((k) => k.correctStamp === 'ergaenzung')!;
    const plain = content.cases.find((k) => k.correctStamp === 'bescheid')!;
    const day = content.days.find((d) => d.cases.includes(needed.id))!.day;
    expect(akteTime(content, needed.id, day, 'ergaenzung')).toBe(akteTime(content, needed.id, day, 'bescheid'));
    const pday = content.days.find((d) => d.cases.includes(plain.id))!.day;
    expect(akteTime(content, plain.id, pday, 'ergaenzung')).toBe(akteTime(content, plain.id, pday, 'bescheid') + 1);
  });

  it('Tag 4 heim: Tag 5 beginnt um 7:00, endet um 14:30, Ankunft 15:00', () => {
    let s = evening(content, day4, 'home');
    expect(s.day).toBe(5);
    expect(formatClock(clockOf(content, s))).toBe('7:00');
    s = work(content, begin(content, s));
    expect(formatClock(clockOf(content, s))).toBe('14:30');
    expect(content.metagames![0]!.metagame.beisl!.slots[arrivalSlot(content, s)!]).toBe('15:00');
  });

  it('Tag 4 Beisl: Tag 5 beginnt um 7:30, Ankunft 16:00', () => {
    let s = evening(content, day4, 'beisl');
    expect(formatClock(clockOf(content, s))).toBe('7:30');
    s = work(content, begin(content, s));
    expect(formatClock(clockOf(content, s))).toBe('15:00');
    expect(arrivalSlot(content, s)).toBe(1);
  });

  it('ausgeschlafen mit einem unnötigen Ergänzungsersuchen: Ankunft 16:00', () => {
    let s = begin(content, evening(content, day4, 'home'));
    const plain = s.queue.find((id) => getAkte(content, id).correctStamp === 'bescheid')!;
    expect(s.queue[0]).toBe(plain);
    s = work(content, s, 'ergaenzung');
    expect(formatClock(clockOf(content, s))).toBe('14:45');
    expect(arrivalSlot(content, s)).toBe(1);
  });

  it('ohne evening am Vortag kein „ausgeschlafen“', () => {
    // Akt I 0.8.0 has an evening on every day; a fixture without one on day 3.
    const c = raw();
    delete c.days.find((d: any) => d.day === 3).evening;
    const other = loadContent(c);
    expect(day4.day).toBe(4);
    const morning = { ...day4, results: day4.results.filter((x) => x.day !== 4), evenings: { ...day4.evenings, 3: { choice: 'home' as const } } };
    expect(formatClock(clockOf(other, morning))).toBe('7:30');
    expect(formatClock(clockOf(content, morning))).toBe('7:00');
  });

  it('nach dem fünften Achterl dauert die erste Akte von Tag 6 eine Viertelstunde länger (Kater)', () => {
    let s = talk(rested5, 'pepi', 3, 3);
    s = readNewspaper(content, readNewspaper(content, s));
    s = talk(s, 'schmaehtandler', 0, 3, 0);
    expect(r(s).fifth).toBe(true);
    s = nextMorning(content, settleEvening(content, leaveBeisl(content, s)));
    expect(s.day).toBe(6);
    s = begin(content, s);
    expect(formatClock(clockOf(content, s))).toBe('7:30');
    const one = solveTop(content, s);
    const without = { ...one, evenings: { ...one.evenings, 5: { choice: 'beisl' as const, steps: [{ opening: [0] }, { left: true as const }] } } };
    expect(clockOf(content, one) - clockOf(content, without)).toBe(1);
  });
});

describe('Gaststube an Tag 5 (SPEC 11)', () => {
  it('Abendkarte: Ankunft und Wahl sind endgültig', () => {
    const card = advanceDay(content, summaryOf(5, { 4: 'home' }));
    expect(card.phase).toBe('evening');
    const home = chooseEvening(content, card, 'home');
    expect(home.phase).toBe('home');
    expect(chooseEvening(content, home, 'beisl')).toBe(home);
    expect(nextMorning(content, home).day).toBe(6);
  });

  it('Ankunft 15:00: Pepi und Schweiger sitzen da, kein Hut eines Zuhörers', () => {
    expect(r(rested5).arrival).toBe(0);
    const room = roomAt(content, rested5)!;
    expect(room.figures.map((f) => f.figure.id).sort()).toEqual(['pepi', 'schweiger']);
    expect(room.hats.map((f) => f.id)).toEqual(['schweiger']);
    expect(room.listening).toBe(false);
  });

  it('um 17:00 hängt Schmähtandlers Hut, er sitzt nicht, Schweigers Gespräch überspringt die Lade', () => {
    let s = readNewspaper(content, readNewspaper(content, rested5));
    expect(slotTime(s)).toBe('17:00');
    const room = roomAt(content, s)!;
    expect(room.hats.map((f) => f.id)).toContain('schmaehtandler');
    expect(room.figures.map((f) => f.figure.id)).not.toContain('schmaehtandler');
    expect(room.listening).toBe(true);
    expect(tickerAt(content, 5, 2)).toContain('Hut');
    s = talk(s, 'schweiger', 0);
    // Node b („Klemmt die Lade no?“) is skipped at 17:00: on to c.
    expect(r(s).dialog!.text).toContain('Wände');
    expect(r(s).dialog!.text).toContain('Garderobe');
  });

  it('ab 18:00 ist Schweiger weg, Schmähtandler sitzt, ab 19:00 Frau Kehrwisch', () => {
    let s = rested5;
    for (let i = 0; i < 3; i++) s = readNewspaper(content, s);
    expect(slotTime(s)).toBe('18:00');
    let ids = roomAt(content, s)!.figures.map((f) => f.figure.id);
    expect(ids).not.toContain('schweiger');
    expect(ids).toContain('schmaehtandler');
    expect(ids).not.toContain('kehrwisch');
    s = readNewspaper(content, s);
    ids = roomAt(content, s)!.figures.map((f) => f.figure.id);
    expect(ids).toContain('kehrwisch');
    expect(tickerAt(content, 5, 3)).toContain('Amtsrat');
    expect(tickerAt(content, 5, 4)).toContain('Kehrwisch');
    expect(tickerAt(content, 5, 0)).toBeNull();
  });

  it('Mosaik: Pepis offene Antwort um 15:00 zählt nicht, um 17:00 als M1, nur einmal', () => {
    const early = talk(rested5, 'pepi', 0);
    expect(standing(content, early).leaks).toEqual([]);
    let s = talk(readNewspaper(content, readNewspaper(content, rested5)), 'pepi', 0, 0);
    expect(standing(content, s).leaks).toEqual([{ id: 'M1', day: 5, slot: '17:00' }]);
    s = talk(s, 'schmaehtandler', 2, 0);
    expect(standing(content, s).leaks).toHaveLength(1);
  });

  it('nach dem fünften Achterl zeigt die witzige Antwort an Schmähtandler die lockere Fassung mit „Wirte“ und zählt als M1', () => {
    let s = rested5;
    for (let i = 0; i < 3; i++) s = readNewspaper(content, s);
    s = talk(s, 'schmaehtandler', 0);
    const shown = r(s).dialog!.answers.find((a) => a.index === 2)!;
    expect(shown.text).toContain('Wirte');
    s = answerDialog(content, s, 2);
    expect(standing(content, s).leaks).toEqual([{ id: 'M1', day: 5, slot: '18:00' }]);
    // Without the fifth Achterl the same answer shows its plain text and counts nothing.
    let t = rested5;
    for (let i = 0; i < 3; i++) t = readNewspaper(content, t);
    t = talk(t, 'schmaehtandler', 2);
    expect(r(t).dialog!.answers.find((a) => a.index === 2)!.text).not.toContain('Wirte');
    t = answerDialog(content, t, 2);
    expect(standing(content, t).leaks).toEqual([]);
  });

  it('der Verstoß bei Pepi erhöht die Verstöße', () => {
    const s = talk(rested5, 'pepi', 3, 1);
    expect(standing(content, s).breaches).toBe(1);
    expect(r(s).lastEnd?.pre).toContain('ned ghört');
  });

  it('Achterl: vier Gespräche kosten vier; leer bietet Pepi das fünfte einmal an', () => {
    let s = talk(rested5, 'pepi', 3, 3);
    s = talk(s, 'schweiger', 3, 1);
    s = readNewspaper(content, s);
    s = talk(s, 'schmaehtandler', 2, 3, 0);
    expect(r(s).drunk).toBe(3);
    s = talk(s, 'pepi', 2);
    expect(r(s).drunk).toBe(4);
    expect(clickFigure(content, s, 'kehrwisch')).toEqual({ kind: 'offer' });
    const declined = answerFifth(content, s, false, 'kehrwisch');
    expect(clickFigure(content, declined, 'kehrwisch')).toEqual({ kind: 'noGlass' });
    expect(r(declined).fifth).toBe(false);
    const accepted = answerFifth(content, s, true, 'kehrwisch');
    expect(r(accepted).fifth).toBe(true);
    expect(r(accepted).drunk).toBe(5);
    expect(r(accepted).dialog!.figure).toBe('kehrwisch');
  });

  it('Schmähtandlers Runde gibt das fünfte Achterl', () => {
    let s = rested5;
    for (let i = 0; i < 3; i++) s = readNewspaper(content, s);
    s = talk(s, 'schmaehtandler', 1);
    expect(r(s).fifth).toBe(true);
    expect(r(s).offered).toBe(false);
  });

  it('Bierdeckel: Striche für jedes Achterl, das Daniel bekommen hat, auch ein fünftes ohne weiteres Gespräch (ab 0.9.1)', () => {
    const mat = (s: GameState) => {
      const t = settleEvening(content, leaveBeisl(content, s));
      return beerMat(content, t, 5)!.drunk;
    };
    // Schmähtandler's round gives the fifth after one talk: two strokes.
    let s = rested5;
    for (let i = 0; i < 3; i++) s = readNewspaper(content, s);
    s = talk(s, 'schmaehtandler', 1, 3, 0);
    expect(r(s).drunk).toBe(1);
    expect(mat(s)).toBe(2);
    // Four talks, the round among them: five strokes, though there was no talk after the fifth.
    let t = talk(rested5, 'pepi', 3, 3);
    t = talk(t, 'schweiger', 3, 1);
    t = readNewspaper(content, t);
    t = talk(t, 'schmaehtandler', 1, 3, 0);
    t = talk(t, 'pepi', 2);
    expect(r(t).drunk).toBe(4);
    expect(r(t).fifth).toBe(true);
    expect(mat(t)).toBe(5);
    // Never more than glasses + 1.
    const glasses = content.metagames![0]!.metagame.beisl!.glasses;
    expect(mat(t)).toBeLessThanOrEqual(glasses + 1);
  });

  it('Pepis Ahnung A2 kommt am Stammtisch nur bei Vertrauen 2', () => {
    let s = talk(rested5, 'pepi', 0, 2); // trust 1 → 2 → 2.5
    expect(standing(content, s).trust.pepi).toBe(2.5);
    s = readNewspaper(content, readNewspaper(content, s));
    s = talk(s, 'pepi', 2);
    expect(r(s).hunches).toEqual(['A2']);
    expect(standing(content, s).hunches).toEqual(['A2']);
    // Without trust 2: „Später, Herr Finanz.“ and no hunch.
    let t = rested5;
    for (let i = 0; i < 3; i++) t = readNewspaper(content, t);
    t = talk(t, 'pepi', 2);
    expect(r(t).hunches).toEqual([]);
    expect(r(t).lastEnd?.text).toContain('Später');
  });

  it('A2 liegt an Tag 7 in der Hand der Pinnwand und lässt sich nicht weglegen', () => {
    let s = talk(rested5, 'pepi', 0, 2);
    s = readNewspaper(content, readNewspaper(content, s));
    s = nextMorning(content, settleEvening(content, leaveBeisl(content, talk(s, 'pepi', 2, 0))));
    s = work(content, begin(content, s));
    s = begin(content, nextMorning(content, chooseEvening(content, advanceDay(content, s), 'home')));
    expect(s.day).toBe(7);
    expect(s.tools).toContain('pinboard');
    const cards = hand(content, gameBoard(content, s));
    expect(cards.map((c) => c.key)).toContain('@hunch|A2');
    expect(hand(content, gameBoard(content, discardClue(s, '@hunch|A2'))).map((c) => c.key)).toContain('@hunch|A2');
  });

  it('Vertrauen bleibt zwischen 0 und 3', () => {
    let s = talk(rested5, 'pepi', 0, 2); // 2.5
    s = readNewspaper(content, readNewspaper(content, s));
    s = talk(s, 'pepi', 0, 1); // +1 → 3 (capped), +0.5 → 3
    expect(standing(content, s).trust.pepi).toBe(3);
    let t = talk(rested5, 'pepi', 3, 1); // 1 → 0.5
    t = readNewspaper(content, readNewspaper(content, t));
    for (let i = 0; i < 1; i++) t = readNewspaper(content, t);
    t = talk(t, 'schmaehtandler', 2, 3, 0); // 1 → 0.5, c +0.5 → 1
    expect(standing(content, t).trust.schmaehtandler).toBe(1);
    expect(standing(content, t).trust.pepi).toBe(0.5);
    expect([0, 0.5, 1, 2.9, 3].map(trustStage)).toEqual([0, 0, 1, 2, 3]);
  });

  it('Bierdeckel: Strichliste, höchstens vier Stichworte nach Vorrang, mit M1 steht „Wirte“ drauf', () => {
    // Akt I 0.8.0: Schmähtandler's node c gives A1, so „Berni“ ranks with the hunches.
    let s = talk(rested5, 'pepi', 0, 2); // Wirte (no mosaic), Hirschen
    s = talk(s, 'schweiger', 2, 0, 0); // Lade, Wände
    s = readNewspaper(content, s);
    s = talk(s, 'pepi', 2, 0); // Eventservice? (hunch)
    s = talk(s, 'schmaehtandler', 0, 2, 0); // Runde KR, Wirte (loose, M1), Berni (hunch A1)
    s = talk(s, 'kehrwisch', 1, 0); // Miete Mo
    const e = r(s);
    expect(e.over).toBe(true);
    expect(e.drunk).toBe(5);
    expect(e.mat).toEqual(['Wirte', 'Hirschen', 'Eventservice?', 'Berni']);
    expect(settleEvening(content, s).phase).toBe('mat');
  });

  it('Zeitung füllt einen Platz ohne Achterl, Heimgehen beendet den Abend, Escape verbraucht den Platz', () => {
    const n = readNewspaper(content, rested5);
    expect(r(n).slot).toBe(1);
    expect(r(n).drunk).toBe(0);
    expect(r(n).uses[0]).toEqual({ kind: 'newspaper' });
    const esc = escapeTalk(content, beginTalk(content, rested5, 'pepi'));
    expect(r(esc).dialog).toBeNull();
    expect(r(esc).slot).toBe(1);
    expect(r(esc).drunk).toBe(1);
    const left = leaveBeisl(content, rested5);
    expect(r(left).over).toBe(true);
    expect(r(left).left).toBe(true);
    let all = rested5;
    for (let i = 0; i < 6; i++) all = readNewspaper(content, all);
    expect(r(all).over).toBe(true);
    expect(r(all).left).toBe(false);
  });

  it('während eines Gesprächs gibt es weder Zeitung noch Heimgehen noch ein zweites Gespräch; die Eröffnung lässt sich nicht mit Escape beenden', () => {
    const s = beginTalk(content, rested5, 'pepi');
    expect(readNewspaper(content, s)).toBe(s);
    expect(leaveBeisl(content, s)).toBe(s);
    expect(beginTalk(content, s, 'schweiger')).toBe(s);
    const fresh = chooseEvening(content, advanceDay(content, summaryOf(5, { 4: 'home' })), 'beisl');
    expect(r(fresh).dialog?.talk).toBeNull();
    expect(escapeTalk(content, fresh)).toBe(fresh);
    expect(closeOpening(content, fresh)).toBe(fresh);
  });

  it('eine Figur ohne freies Gespräch: busy oder null, ohne Kosten', () => {
    expect(clickFigure(content, rested5, 'kehrwisch')).toEqual({ kind: 'busy', text: content.figures!.find((f) => f.id === 'kehrwisch')!.busy });
    const s = talk(rested5, 'pepi', 3, 3);
    expect(clickFigure(content, s, 'pepi').kind).toBe('busy');
    expect(beginTalk(content, s, 'pepi')).toBe(s);
  });
});

describe('Bedingungen ab 0.9.0 (SPEC 3)', () => {
  it('trust, leak, hunch, evening außerhalb des Abends', () => {
    let s = talk(readNewspaper(content, readNewspaper(content, rested5)), 'pepi', 0, 2);
    s = talk(s, 'pepi', 2);
    expect(conditionMet(content, s, { trust: ['pepi', 2] })).toBe(true);
    expect(conditionMet(content, s, { trust: ['schweiger', 1] })).toBe(false);
    expect(conditionMet(content, s, { leak: 'M1' })).toBe(true);
    expect(conditionMet(content, s, { leak: 'M9' })).toBe(false);
    expect(conditionMet(content, s, { hunch: 'A2' })).toBe(true);
    expect(conditionMet(content, s, { evening: 5 })).toBe(true);
    expect(conditionMet(content, s, { evening: 4 })).toBe(false);
    expect(conditionMet(content, s, { not: { evening: 4 } })).toBe(true);
    // Only inside an evening.
    expect(conditionMet(content, s, { loose: false })).toBe(false);
  });

  it('ohne Abende gelten die Startwerte', () => {
    expect(conditionMet(content, day4, { trust: ['pepi', 1] })).toBe(true);
    expect(conditionMet(content, day4, { trust: ['kehrwisch', 0.5] })).toBe(true);
    expect(conditionMet(content, day4, { trust: ['kehrwisch', 1] })).toBe(false);
  });
});

describe('Spielstand mit evenings (SPEC 9)', () => {
  it('Neuladen mitten im Abend und mitten im Gespräch führt an dieselbe Stelle, ohne doppelt zu zählen', () => {
    const store = new MemoryStore();
    let s = talk(rested5, 'pepi', 0);
    saveGame(store, s);
    const back = loadGame(store, content)!;
    expect(back.phase).toBe('beisl');
    expect(r(back).dialog).toEqual(r(s).dialog);
    expect(r(back).drunk).toBe(1);
    expect(standing(content, back).trust).toEqual(standing(content, s).trust);
    s = readNewspaper(content, answerDialog(content, back, 0));
    saveGame(store, s);
    const again = loadGame(store, content)!;
    expect(r(again).slot).toBe(2);
    expect(r(again).drunk).toBe(1);
  });

  it('Neuladen auf dem Bierdeckel bleibt dort', () => {
    const store = new MemoryStore();
    const s = settleEvening(content, leaveBeisl(content, rested5));
    expect(s.phase).toBe('mat');
    saveGame(store, s);
    expect(loadGame(store, content)!.phase).toBe('mat');
  });

  it('ein Gespräch, dessen Antwort es nicht mehr gibt, gilt als beendet', () => {
    const s = beginTalk(content, rested5, 'pepi');
    const broken = { ...s, evenings: { ...s.evenings, 5: { choice: 'beisl' as const, steps: [{ opening: [0] }, { talk: T5.pepi, answers: [9] }] } } };
    expect(r(broken).dialog).toBeNull();
    expect(r(broken).slot).toBe(1);
  });

  it('Spielstände von 0.8.0 laden (Tag 4, 5, 6)', () => {
    for (const [day, phase] of [
      [4, 'summary'],
      [5, 'desk'],
      [6, 'intro'],
    ] as const) {
      const store = new MemoryStore();
      const s = summaryOf(day === 6 ? 5 : day);
      const old: any = { ...s, phase, day };
      delete old.evenings;
      store.setItem('taxes-please/save/v1', JSON.stringify(old));
      const back = loadGame(store, content)!;
      expect(back.evenings).toEqual({});
      expect(back.day).toBe(day);
      // No evening chosen before: no „ausgeschlafen“.
      expect(clockOf(content, { ...back, results: back.results.filter((x) => x.day !== day) })).toBe(30);
    }
    // At the summary of day 4 the evening card comes next.
    const store = new MemoryStore();
    const old: any = { ...day4 };
    delete old.evenings;
    store.setItem('taxes-please/save/v1', JSON.stringify(old));
    expect(advanceDay(content, loadGame(store, content)!).phase).toBe('evening');
  });

  it('eine Abendphase ohne passende Wahl geht zurück zur Auswertung', () => {
    const store = new MemoryStore();
    store.setItem('taxes-please/save/v1', JSON.stringify({ ...day4, phase: 'beisl' }));
    expect(loadGame(store, content)!.phase).toBe('summary');
  });
});

describe('Der Code kennt keine Figur, keinen Platz und keine Uhrzeit des Beisl (SPEC 11)', () => {
  it('andere Figuren, Plätze 17:00 bis 22:00, anderes listens und andere Texte laufen ohne Codeänderung', () => {
    const c = raw();
    c.figures = [
      { id: 'wirtin', name: 'Frau Mayer', short: 'Mayer', role: 'Wirtin', initials: 'FM', color: '#aa5500', trust: 0 },
      { id: 'gast', name: 'Herr Huber', short: 'Huber', role: 'Gast', initials: 'HH', color: '#335577', trust: 2, hat: { shape: 'schirm', label: 'Schirm' }, listens: true },
    ];
    c.hunches = [{ id: 'X1', from: 'gast', text: 'Eine Ahnung.' }];
    // Without the figures of Akt I there are no hunches A1 to A4 and no mosaic stones: no question or event may ask for them.
    for (const d of c.days) {
      for (const q of d.questions ?? []) q.clues = q.clues.filter((x: any) => !x.hunch);
      d.storyEvents = d.storyEvents.filter((e: any) => !/"(leak|hunch|trust)"/.test(JSON.stringify(e.condition ?? {})));
    }
    c.texts.tones = { laut: 'laut', leise: 'leise' };
    const m = c.metagame;
    m.clock.startRested = '06:00';
    m.beisl = { commute: 0, slots: ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00'], close: '23:00', phases: [{ from: '17:00', label: 'früh' }], glasses: 2, newspaper: 'Nichts.' };
    for (const d of c.days) delete d.evening;
    const d1 = c.days.find((d: any) => d.day === 1);
    d1.evening = {
      kind: 'kurz',
      card: 'Karte.',
      home: { text: 'Daheim.' },
      beisl: {
        board: 'Tafel.',
        present: [
          { figure: 'wirtin', seat: 'ecktisch', from: '17:00', to: '22:00' },
          { figure: 'gast', seat: 'schank', from: '20:00', to: '22:00', hatFrom: '17:00' },
        ],
        opening: { figure: 'wirtin', start: 'a', nodes: { a: { text: 'Hallo.' } } },
        talks: [
          {
            id: 'x-wirtin',
            figure: 'wirtin',
            from: '17:00',
            to: '18:00',
            start: 'a',
            nodes: { a: { text: 'Na?', mat: 'Wort', answers: [{ tone: 'laut', text: 'Viel Arbeit.', leak: 'Z', trust: 1.5, hunch: 'X1' }, { tone: 'leise', text: 'Nichts.' }] } },
          },
        ],
        maxTalks: 1,
        closeText: 'Aus.',
      },
    };
    const other = loadContent(c);
    let s = newGame(other);
    s = work(other, begin(other, s));
    expect(arrivalSlot(other, s)).toBe(0);
    s = chooseEvening(other, advanceDay(other, s), 'beisl');
    expect(r2(other, s).dialog!.answers).toEqual([]);
    s = closeOpening(other, s);
    expect(r2(other, s).openingDone).toBe(true);
    expect(roomAt(other, s)!.listening).toBe(true);
    s = beginTalk(other, s, 'wirtin');
    s = answerDialog(other, s, 0);
    expect(standing(other, s)).toMatchObject({ trust: { wirtin: 1.5, gast: 2 }, leaks: [{ id: 'Z', day: 1, slot: '17:00' }], hunches: ['X1'] });
    expect(clickFigure(other, s, 'wirtin').kind).toBe('busy');
    expect(r2(other, s).mat).toEqual(['Wort']);
    s = settleEvening(other, leaveBeisl(other, s));
    s = nextMorning(other, s);
    expect(formatClock(clockOf(other, s))).toBe('7:30');
  });
});

const r2 = (c: Content, s: GameState) => replayEvening(c, s)!;

describe('Bierdeckel am Morgen (SPEC 7.9)', () => {
  /** Day 5 in the Beisl until Pepi's talk at 15:00, then upstairs; the morning of day 6. */
  const morning6 = (c: Content = content) => {
    let s = summaryOf(5, { 4: 'home' }, c);
    s = opening(c, chooseEvening(c, advanceDay(c, s), 'beisl'));
    s = beginTalk(c, s, 'schweiger');
    for (const a of [3, 0]) s = answerDialog(c, s, a);
    s = settleEvening(c, leaveBeisl(c, s));
    expect(s.phase).toBe('mat');
    return nextMorning(c, s);
  };

  it('steckt am Morgen nach dem Beisl an der Stelle der Zuhause-Karte, mit Strichliste, Stichworten und Notiz', () => {
    const s = morning6();
    expect(keepsake(content, s)).toEqual({ kind: 'mat', day: 5 });
    expect(homeNote(content, s)).toBeNull();
    const ev = content.days.find((d) => d.day === 5)!.evening!.beisl!;
    expect(beerMat(content, s, 5)).toEqual({ day: 5, drunk: 1, words: ['Wände'], note: ev.mat!.note, noteFrom: ev.mat!.noteFrom });
  });

  it('nach einem Heimabend bleibt die Zuhause-Karte; ein späterer Zettel mit keep home löst den Bierdeckel ab', () => {
    // Akt I 0.8.0 has no note with keep „home“; a fixture with one on day 4 and one on day 6.
    const withNotes = (later: boolean) => {
      const c = raw();
      c.days.find((d: any) => d.day === 4).storyEvents.push({ type: 'note', from: 'Nachbarin', text: 'Gute Nacht.', keep: 'home' });
      if (later) c.days.find((d: any) => d.day === 6).storyEvents.push({ type: 'note', from: 'Nachbarin', text: 'Neue Nachricht.', keep: 'home' });
      return loadContent(c);
    };
    const one = withNotes(false);
    let s = summaryOf(5, { 4: 'home' }, one);
    s = nextMorning(one, chooseEvening(one, advanceDay(one, s), 'home'));
    expect(keepsake(one, s)).toMatchObject({ kind: 'note', note: { text: 'Gute Nacht.' } });
    expect(keepsake(one, morning6(one))).toEqual({ kind: 'mat', day: 5 });
    const other = withNotes(true);
    const later = beginWork(morning6(other), other);
    expect(keepsake(other, later)).toMatchObject({ kind: 'note', note: { text: 'Neue Nachricht.' } });
  });
});
