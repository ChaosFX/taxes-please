import { describe, expect, it } from 'vitest';
import { correctAnswer } from '../../src/core/evaluate';
import {
  advanceDay,
  applyStamp,
  beginWork,
  chooseEvening,
  chooseEvent,
  closingDue,
  continueAfterAct,
  dayInfo,
  drawNext,
  dueDeskEvents,
  enterAmount,
  fileCurrent,
  finishPrologue,
  goHome,
  homeNote,
  introItems,
  markDeliverySeen,
  newGame,
  nextMorning,
  pendingEventCard,
  rememberCodexPlace,
  seeBoard,
  settleEvening,
  showDeskEvent,
  stayLate,
  type GameState,
} from '../../src/core/game';
import { clueKey } from '../../src/core/board';
import { dayEnds } from '../../src/core/dayends';
import { answerDialog, arrivalSlot, beginTalk, beislOf, leaveBeisl, replayEvening, standing } from '../../src/core/evening';
import { ContentError, getAkte, loadContent } from '../../src/core/loader';
import { clockOf, conditionMet, errorsBetween, formatClock, quartersOf } from '../../src/core/metagame';
import { loadGame, saveGame } from '../../src/core/save';
import type { CaseError, CaseResult, Content } from '../../src/core/types';
import { MemoryStore, clone, rawContentFiles, fixtureContent, nextDay, settle } from './helpers';

const content = fixtureContent();
const raw = () => clone(rawContentFiles()[0]!.data) as any;
const day = (c: any, n: number) => c.days.find((x: any) => x.day === n);
const CARD = 'e-tag9-zusatzakte';
const events = (c: Content, d: number) => dayInfo(c, d).storyEvents;
const cardIndex = events(content, 9).findIndex((e) => e.type === 'event');
/** Wallner's talk on day 9 in three versions (akt1 0.8.0): good, middle, strict. */
const talks9 = events(content, 9).flatMap((e, i) => (e.type === 'dialog' && 'condition' in e && e.condition ? [i] : []));
/** Pernold's call on day 10 after 10-5: without M4, with M4. */
const calls10 = events(content, 10).flatMap((e, i) => (e.type === 'call' ? [i] : []));
/** Wallner's verdict at the end of day 10 in three versions. */
const verdicts10 = events(content, 10).flatMap((e, i) => (e.type === 'dialog' && 'condition' in e && e.condition ? [i] : []));
const slotOf = (s: GameState) => {
  const i = arrivalSlot(content, s);
  return i === null ? null : beislOf(content, s.day)!.slots[i];
};
/** `n` errors of one kind, for prepared game states. */
const someErrors = (n: number): CaseError[] => Array.from({ length: n }, () => ({ kind: 'stempel-falsch', given: 'bescheid', expected: 'ergaenzung' }) as CaseError);
/** The state with `n` more errors on a result of `onDay`. */
const withErrors = (s: GameState, onDay: number, n: number): GameState => {
  const i = s.results.findIndex((r) => r.day === onDay);
  return { ...s, results: s.results.map((r, k) => (k === i ? { ...r, errors: [...r.errors, ...someErrors(n)] } : r)) };
};

function problems(c: unknown): string[] {
  try {
    loadContent(c);
  } catch (e) {
    if (e instanceof ContentError) return e.problems;
    throw e;
  }
  return [];
}

/** Draws the top Akte, solves it correctly and files it. */
function solveTop(s: GameState, c: Content = content): GameState {
  s = drawNext(s, c);
  const a = correctAnswer(getAkte(c, s.current!.akteId));
  s = { ...s, current: { ...s.current!, answer: { ...a, stamp: undefined } } };
  return fileCurrent(c, applyStamp(c, s, a.stamp!, a.inquiry));
}

/** Closes the story events due at the desk; an event card gets `option`. */
const closeEvents = (c: Content, s: GameState, option = 0): GameState => settle(c, s, option);

/** Closes the story events due at the desk except event cards; stops at one. */
function closeNotes(c: Content, s: GameState): GameState {
  for (let due = dueDeskEvents(c, s)[0]; due !== undefined && events(c, s.day)[due]!.type !== 'event'; due = dueDeskEvents(c, s)[0]) s = showDeskEvent(c, s, due);
  return s;
}

/** Plays the desk until the summary, or until the question at closing time comes. */
function work(s: GameState, c: Content = content, option = 0): GameState {
  for (let n = 0; n < 100 && s.phase === 'desk'; n++) {
    s = closeEvents(c, s, option);
    if (s.phase !== 'desk' || closingDue(c, s)) return s;
    s = solveTop(s, c);
  }
  return s;
}

/** Plays the stack of the day; stops when it is empty (event cards at the end not chosen yet). */
function workStack(s: GameState, c: Content = content): GameState {
  for (let n = 0; n < 100 && s.phase === 'desk' && (s.queue.length || s.current); n++) s = solveTop(closeNotes(c, s), c);
  return closeNotes(c, s);
}

/** From the day card to the desk, with `option` on an event card of the morning. */
function begin(s: GameState, option = 0, c: Content = content): GameState {
  s = finishPrologue(c, s);
  const card = pendingEventCard(c, s);
  if (card !== null) s = chooseEvent(c, s, card, option);
  return beginWork(s, c);
}

/** Every day before `d` played perfectly with the first option (staying at closing time), standing at the day card of `d`. */
function reach(d: number, c: Content = content): GameState {
  let s = newGame(c);
  for (let n = 0; n < 20 && s.day < d; n++) {
    s = begin(s, 0, c);
    for (let k = 0; k < 5 && s.phase === 'desk'; k++) {
      s = work(s, c);
      if (closingDue(c, s)) s = stayLate(c, s);
    }
    s = nextDay(c, s);
  }
  expect(s.day).toBe(d);
  return s;
}

const day9 = reach(9);

describe('Uhr (SPEC 4b)', () => {
  it('wer richtig spielt und an Tag 9 die Zusatzakte nimmt, ist nie zu spät und wird nie gefragt; Tagesenden wie im Inhaltsbericht', () => {
    const report = new Map(dayEnds(content).map((d) => [d.day, d.end]));
    let s = newGame(content);
    const ends: Record<number, string> = {};
    for (let n = 0; n < 20 && s.phase !== 'actEnd'; n++) {
      s = begin(s, 0);
      for (let n = 0; n < 100 && s.phase === 'desk'; n++) {
        s = closeEvents(content, s);
        expect(closingDue(content, s)).toBe(false);
        if (s.phase === 'desk') s = solveTop(s);
      }
      expect(s.phase).toBe('summary');
      expect(clockOf(content, s)).toBe(report.get(s.day));
      ends[s.day] = formatClock(clockOf(content, s));
      s = nextDay(content, s);
    }
    expect(s.late).toEqual([]);
    expect(s.closingAsked).toBeNull();
    // Auftrag 10: a needed Ergänzungsersuchen costs no time in Akt I any more.
    // Akt I 0.8.0: Wallner's Zusatzakte at the end of day 9 takes an hour.
    expect(ends).toEqual({ 1: '14:15', 2: '14:30', 3: '14:30', 4: '14:15', 5: '15:00', 6: '14:15', 7: '14:15', 8: '14:15', 9: '16:30', 10: '15:00' });
  });

  it('ein unnötiges Ergänzungsersuchen kostet unnecessaryErgaenzungTime; Kodex, Zoom, Rechner, Kalender und Pinnwand bewegen die Uhr nicht', () => {
    let s = begin(reach(3));
    const start = clockOf(content, s);
    expect(formatClock(start)).toBe('7:30');
    s = drawNext(s, content); // 3-1, correct: Bescheid
    const id = s.current!.akteId;
    // Everything except filing leaves the clock alone.
    s = rememberCodexPlace(s, 'R1');
    s = markDeliverySeen(s, 3);
    s = seeBoard(content, s);
    s = enterAmount(s, 'x', '12');
    expect(clockOf(content, s)).toBe(start);
    s = fileCurrent(content, applyStamp(content, s, 'ergaenzung'));
    expect(getAkte(content, id).correctStamp).toBe('bescheid');
    expect(clockOf(content, s)).toBe(start + 7 + 1);
  });

  it('Folgeakte mit followUpTime, Case.time vor Day.caseTime (9-6)', () => {
    let s = begin(reach(4));
    s = solveTop(s); // 3-4/folge
    expect(formatClock(clockOf(content, s))).toBe('8:00');
    let t = begin(day9, 0);
    while (t.queue[0] !== '9-6') t = solveTop(closeNotes(content, t));
    const before = clockOf(content, t);
    t = solveTop(t);
    expect(clockOf(content, t) - before).toBe(2);
  });
});

describe('Zusatzakte am Tagesende von Tag 9 (SPEC 4c, 4d, 11, akt1 0.8.0)', () => {
  it('ohne Fehler kommt die Karte, wenn der Stapel leer ist, und hält den Tag an; die Wahl ist endgültig', () => {
    let s = workStack(begin(day9));
    expect(s.phase).toBe('desk');
    expect(s.queue).toEqual([]);
    expect(dueDeskEvents(content, s)).toEqual([cardIndex]);
    expect(events(content, 9)[cardIndex]).toMatchObject({ type: 'event', id: CARD, at: 'end' });
    expect(formatClock(clockOf(content, s))).toBe('15:30');
    expect(closingDue(content, s)).toBe(false);
    s = chooseEvent(content, s, cardIndex, 0);
    expect(s.eventChoices[CARD]).toBe(0);
    expect(chooseEvent(content, s, cardIndex, 1)).toBe(s);
    expect(s.meters.rating).toBe(1);
    expect(s.phase).toBe('summary');
  });

  it('„Die Mappe nehmen“: Tagesende eine Stunde später, Ankunft 17:00, Tag 9 nicht zu spät, keine Frage zum Dienstschluss', () => {
    const s = chooseEvent(content, workStack(begin(day9)), cardIndex, 0);
    expect(formatClock(clockOf(content, s))).toBe('16:30');
    expect(s.late).toEqual([]);
    expect(s.closingAsked).toBeNull();
    expect(slotOf(s)).toBe('17:00');
  });

  it('die zweite Option kostet keine Zeit: Ende 15:30, Ankunft 16:00', () => {
    const s = chooseEvent(content, workStack(begin(day9)), cardIndex, 1);
    expect(formatClock(clockOf(content, s))).toBe('15:30');
    expect(s.late).toEqual([]);
    expect(slotOf(s)).toBe('16:00');
  });

  it('mit mehr als sechs Fehlern an Tag 1 bis 8 keine Zusatzakte', () => {
    const s = work(begin(withErrors(day9, 8, 7)));
    expect(s.phase).toBe('summary');
    expect(s.eventsShown[9]).toContain(cardIndex);
    expect(CARD in s.eventChoices).toBe(false);
    expect(formatClock(clockOf(content, s))).toBe('15:30');
  });

  it('Wallners Zwischengespräch: genau eine von drei Fassungen je nach Fehlern an Tag 1 bis 8', () => {
    expect(talks9).toHaveLength(3);
    const shown = (n: number) => introItems(content, finishPrologue(content, withErrors(day9, 8, n))).flatMap((it) => (it.index !== null && talks9.includes(it.index) ? [it.index] : []));
    expect(shown(0)).toEqual([talks9[0]]);
    expect(shown(6)).toEqual([talks9[0]]);
    expect(shown(7)).toEqual([talks9[1]]);
    expect(shown(15)).toEqual([talks9[1]]);
    expect(shown(16)).toEqual([talks9[2]]);
    // Only the days named count.
    expect(errorsBetween(withErrors(day9, 8, 3).results, [1, 8])).toBe(3);
    expect(errorsBetween(withErrors(day9, 8, 3).results, [1, 7])).toBe(0);
  });
});

describe('Tag 10: Pernolds Anruf und Wallners Urteil (SPEC 11, akt1 0.8.0)', () => {
  /** Day 9 with the Zusatzakte, then the Beisl; Schweiger at 17:00 with `answer` at his first node, then home. */
  function day10(answer: number | null): GameState {
    let s = chooseEvent(content, workStack(begin(day9)), cardIndex, 0);
    s = chooseEvening(content, advanceDay(content, s), 'beisl');
    for (let d = replayEvening(content, s)?.dialog; d && d.talk === null && d.answers.length; d = replayEvening(content, s)?.dialog) s = answerDialog(content, s, d.answers[0]!.index);
    if (answer !== null) {
      s = beginTalk(content, s, 'schweiger');
      s = answerDialog(content, s, answer);
      for (let d = replayEvening(content, s)?.dialog; d && !d.ended && d.answers.length; d = replayEvening(content, s)?.dialog) s = answerDialog(content, s, d.answers[0]!.index);
    }
    return nextMorning(content, settleEvening(content, leaveBeisl(content, s)));
  }
  /** Day 10 up to and with 10-5. */
  const to105 = (s: GameState) => {
    s = begin(s);
    while (s.results.at(-1)?.akteId !== '10-5') s = solveTop(closeNotes(content, s));
    return s;
  };

  it('nach 10-5 genau ein Anruf von Pernold: ohne M4 die eine Fassung, mit M4 (Lade bestätigt bei hängendem Hut) die andere', () => {
    expect(calls10).toHaveLength(2);
    const without = to105(day10(null));
    expect(dueDeskEvents(content, without)).toEqual([calls10[0]]);
    const told = day10(0);
    expect(standing(content, told).leaks.map((l) => l.id)).toContain('M4');
    const withM4 = to105(told);
    expect(dueDeskEvents(content, withM4)).toEqual([calls10[1]]);
  });

  it('Neuladen nach 10-5 zeigt den Anruf nicht noch einmal und verliert kein Ereignis am Tagesende', () => {
    const store = new MemoryStore();
    let s = to105(day10(null));
    s = showDeskEvent(content, s, calls10[0]!);
    saveGame(store, s);
    s = loadGame(store, content)!;
    expect(dueDeskEvents(content, s)).toEqual([]);
    while (s.queue.length) s = solveTop(closeNotes(content, s));
    const atEnd = dueDeskEvents(content, s);
    // One verdict, then the poster.
    expect(atEnd.filter((i) => verdicts10.includes(i))).toEqual([verdicts10[0]]);
    expect(events(content, 10)[atEnd.at(-1)!]!.type).toBe('note');
  });

  it('Wallners Urteil: genau eine von drei Fassungen je nach Fehlern an Tag 1 bis 10, danach Auswertung, Abendkarte, Ende von Akt I', () => {
    const verdict = (n: number) => {
      let s = withErrors(reach(10), 9, n);
      s = begin(s);
      while (s.queue.length || s.current) s = solveTop(closeNotes(content, s));
      return dueDeskEvents(content, s).filter((i) => verdicts10.includes(i));
    };
    expect(verdict(0)).toEqual([verdicts10[0]]);
    expect(verdict(8)).toEqual([verdicts10[0]]);
    expect(verdict(9)).toEqual([verdicts10[1]]);
    expect(verdict(20)).toEqual([verdicts10[1]]);
    expect(verdict(21)).toEqual([verdicts10[2]]);
    let s = work(begin(reach(10)));
    expect(s.phase).toBe('summary');
    s = advanceDay(content, s);
    expect(s.phase).toBe('evening');
    expect(nextDay(content, work(begin(reach(10)))).phase).toBe('actEnd');
  });
});

describe('Dienstschluss mit vorbereitetem Spielstand (SPEC 4d, 4e, 11)', () => {
  /** Day 9 with an unnecessary Ergänzungsersuchen on every Akte that needs a Bescheid: an Akte left after 16:00. */
  function slowDay9(): GameState {
    let s = begin(day9);
    for (let n = 0; n < 100 && s.phase === 'desk' && !closingDue(content, s); n++) {
      s = closeNotes(content, s);
      if (closingDue(content, s) || !(s.queue.length || s.current)) break;
      s = drawNext(s, content);
      const a = correctAnswer(getAkte(content, s.current!.akteId));
      s = { ...s, current: { ...s.current!, answer: { ...a, stamp: undefined } } };
      s = fileCurrent(content, applyStamp(content, s, 'ergaenzung', a.inquiry));
    }
    return s;
  }

  it('Bleiben macht den Tag zu spät; am nächsten Morgen kein Zettel (Akt I hat keine lateNote)', () => {
    let s = slowDay9();
    expect(closingDue(content, s)).toBe(true);
    expect(s.queue.length).toBeGreaterThan(0);
    s = stayLate(content, s);
    expect(s.late).toEqual([9]);
    s = work(s);
    expect(s.phase).toBe('summary');
    s = nextDay(content, s);
    expect(s.day).toBe(10);
    expect(introItems(content, s)[0]!.index).not.toBeNull();
    expect(homeNote(content, s)).toBeNull();
  });

  it('Gehen legt die Akte für morgen ganz oben hin; Tag 9 pünktlich', () => {
    let s = slowDay9();
    const left = [...s.queue];
    s = goHome(content, s);
    s = closeEvents(content, s);
    expect(s.phase).toBe('summary');
    expect(s.late).toEqual([]);
    expect(s.backlog.map((b) => b.akteId)).toEqual(left);
    s = nextDay(content, s);
    expect(s.queue.slice(0, left.length)).toEqual(left);
    s = solveTop(beginWork(s, content));
    expect(s.results.at(-1)).toMatchObject({ akteId: left[0], day: 10, from: 9 });
  });

  it('Rückstand am letzten Tag: Gehen an Tag 10 zeigt Abend-Ereignisse, Auswertung, Ende von Akt I mit Rückstand', () => {
    let s = begin(reach(10));
    // Late enough: the clock past leave with Akten left (a backlog Akte from day 1 takes 9 quarter hours).
    s = { ...s, results: [...s.results, ...['1-1', '1-2', '1-3', '2-1'].map((akteId) => ({ akteId, day: 10, from: 1, answer: { positions: {}, stamp: 'bescheid' as const }, errors: [] }))] };
    expect(closingDue(content, s)).toBe(true);
    const left = s.queue.length;
    s = goHome(content, s);
    expect(s.phase).toBe('desk');
    const evening = dueDeskEvents(content, s);
    expect(evening.length).toBeGreaterThan(0);
    s = closeEvents(content, s);
    expect(s.phase).toBe('summary');
    s = nextDay(content, s);
    expect(s.phase).toBe('actEnd');
    expect(s.backlog).toHaveLength(left);
    expect(continueAfterAct(content, s)).toBe(s);
  });
});

describe('Bedingung errors (SPEC 3, ab 0.9.2)', () => {
  const base = { results: [] as CaseResult[], flags: [], late: [], board: reach(1).board };
  const result = (akteId: string, onDay: number, n: number, from?: number): CaseResult => ({ akteId, day: onDay, ...(from ? { from } : {}), answer: { positions: {}, stamp: 'bescheid' }, errors: someErrors(n) });
  const errors = (from: number, to: number, max: number) => ({ errors: { days: [from, to] as [number, number], max } });

  it('Grenze genau bei max', () => {
    const s = { ...base, results: [result('1-1', 1, 2), result('2-1', 2, 1), result('3-1', 3, 5)] };
    expect(conditionMet(content, s, errors(1, 2, 3))).toBe(true);
    expect(conditionMet(content, s, errors(1, 2, 2))).toBe(false);
    expect(conditionMet(content, s, errors(1, 3, 8))).toBe(true);
    expect(conditionMet(content, s, errors(1, 3, 7))).toBe(false);
    expect(conditionMet(content, s, errors(4, 4, 0))).toBe(true);
  });

  it('Rückstand zählt am Tag des Ablegens', () => {
    const s = { ...base, results: [result('3-2', 4, 2, 3)] };
    expect(conditionMet(content, s, errors(3, 3, 0))).toBe(true);
    expect(conditionMet(content, s, errors(4, 4, 1))).toBe(false);
    expect(conditionMet(content, s, errors(4, 4, 2))).toBe(true);
  });

  it('laufender Tag am Tagesende: die bisher abgelegten Akten zählen', () => {
    const c = raw();
    day(c, 2).storyEvents.push({ type: 'note', from: 'Test', text: 'Fehlerfrei bis heute.', at: 'end', condition: errors(1, 2, 0) });
    const other = loadContent(c);
    const i = events(other, 2).length - 1;
    const day2 = reach(2, other);
    /** The stack of day 2 to its end, without closing the events at the end. */
    const stack = (t: GameState) => {
      while (t.queue.length) t = solveTop(closeNotes(other, t), other);
      return t;
    };
    // All right: the note comes at the end.
    let s = stack(begin(day2, 0, other));
    expect(dueDeskEvents(other, s)).toContain(i);
    // One error today, on the first Akte: it does not.
    s = solveTop(begin(day2, 0, other), other);
    s = stack(withErrors(s, 2, 1));
    expect(dueDeskEvents(other, s)).not.toContain(i);
    expect(s.eventsShown[2]).toContain(i);
  });

  it('im Abend: mit dem Stand dieses Tages', () => {
    const c = raw();
    const opening = day(c, 1).evening.beisl.opening;
    const start = opening.nodes[opening.start];
    start.text = [{ if: errors(1, 1, 0), text: 'Fehlerfrei.' }, { text: 'Mit Fehlern.' }];
    const other = loadContent(c);
    const evening1 = (wrong: boolean) => {
      let s = work(begin(newGame(other), 0, other), other);
      if (wrong) s = withErrors(s, 1, 1);
      return replayEvening(other, chooseEvening(other, advanceDay(other, s), 'beisl'))!.dialog!.text;
    };
    expect(evening1(false)).toContain('Fehlerfrei.');
    expect(evening1(true)).toContain('Mit Fehlern.');
  });

  it('Loader: kaputte Beispiele', () => {
    const at = (d: number, i: number, condition: unknown, edit?: (e: any) => void) => {
      const c = raw();
      const e = day(c, d).storyEvents[i];
      e.condition = condition;
      edit?.(e);
      return problems(c);
    };
    const has = (p: string[], part: string) => expect(p.some((x) => x.includes(part)), p.join('\n')).toBe(true);
    has(at(9, 2, errors(5, 3, 6)), 'errors.days von Tag 5 liegt nach bis Tag 3');
    has(at(9, 2, errors(1, 8, -1)), 'errors.max -1 ist keine ganze Zahl ab 0');
    has(at(9, 2, errors(1, 8, 1.5)), 'errors.max 1.5 ist keine ganze Zahl ab 0');
    has(at(9, 2, { errors: { days: [1.5, 8], max: 6 } }), 'errors.days braucht zwei ganze Zahlen');
    has(at(9, 2, errors(1, 9, 6)), 'das geht am selben Tag nur mit at „end“ oder im Abend');
    has(at(9, 2, errors(1, 10, 6)), 'errors.days reicht bis Tag 10, nach Tag 9');
    has(at(9, 2, errors(0, 8, 6)), 'errors.days nennt Tag 0');
    has(at(9, 2, { errors: { days: [1, 8] } }), 'Tag 9, storyEvents.2');
    // The same day is fine at the end of the day.
    expect(at(9, 2, errors(1, 9, 6), (e) => (e.at = 'end'))).toEqual([]);
  });
});

describe('Bedingungen (SPEC 3)', () => {
  const base = { results: [], flags: [], late: [], board: reach(1).board };

  it('jede Form', () => {
    const s = {
      ...base,
      flags: ['a'],
      late: [3],
      results: [{ akteId: '3-4', day: 3, answer: { positions: {}, stamp: 'ergaenzung' as const }, errors: [] }],
      board: { placed: { q2: [] }, pinned: [], seenClues: [], seenAnswers: [], misses: 0 },
    };
    expect(conditionMet(content, s, { flag: 'a' })).toBe(true);
    expect(conditionMet(content, s, { flag: 'b' })).toBe(false);
    expect(conditionMet(content, s, { case: '3-4', stamp: 'ergaenzung' })).toBe(true);
    expect(conditionMet(content, s, { case: '3-4', stamp: 'bescheid' })).toBe(false);
    expect(conditionMet(content, s, { case: '3-4/folge', stamp: 'bescheid' })).toBe(false);
    expect(conditionMet(content, s, { late: 3 })).toBe(true);
    expect(conditionMet(content, s, { late: 4 })).toBe(false);
    expect(conditionMet(content, s, { not: { flag: 'b' } })).toBe(true);
    expect(conditionMet(content, s, { all: [{ flag: 'a' }, { late: 3 }] })).toBe(true);
    expect(conditionMet(content, s, { all: [{ flag: 'a' }, { late: 4 }] })).toBe(false);
    expect(conditionMet(content, s, { any: [{ flag: 'b' }, { late: 3 }] })).toBe(true);
    expect(conditionMet(content, s, { any: [{ flag: 'b' }, { late: 4 }] })).toBe(false);
    expect(conditionMet(content, s, { errors: { days: [1, 3], max: 0 } })).toBe(true);
  });

  it('answered: erst wenn alle Hinweise der Frage hängen', () => {
    const q = content.days.flatMap((d) => d.questions ?? []).find((x) => x.clues.some((k) => 'given' in k && k.given))!;
    const open = q.clues.filter((k) => !('given' in k && k.given)).map(clueKey);
    expect(open.length).toBeGreaterThan(0);
    const board = (keys: string[]) => ({ ...base, board: { placed: { [q.id]: keys }, pinned: [], seenClues: [], seenAnswers: [], misses: 0 } });
    expect(conditionMet(content, board([]), { answered: q.id })).toBe(false);
    expect(conditionMet(content, board(open), { answered: q.id })).toBe(true);
  });

  it('nicht erfüllt: erscheint nicht und gilt als erledigt, auch wenn die Bedingung später hält', () => {
    const c = raw();
    day(c, 3).storyEvents.push({ type: 'dialog', from: 'X', text: 'Nur nach Ergänzungsersuchen zu 3-1.', at: { case: '3-2' }, condition: { case: '3-1', stamp: 'ergaenzung' } });
    const other = loadContent(c);
    const i = events(other, 3).length - 1;
    let s = begin(reach(3, other), 0, other);
    s = solveTop(s, other); // 3-1 with Bescheid
    s = solveTop(s, other); // 3-2
    expect(dueDeskEvents(other, s)).not.toContain(i);
    expect(s.eventsShown[3]).toContain(i);
  });
});

describe('Rückstand über zwei Tage (SPEC 4e)', () => {
  /** Day 3 with leave early, so the question comes after the first Akte. */
  function early(): Content {
    const c = raw();
    c.metagame.clock.leave = '08:00';
    // Someone speaks after 3-4; 3-4 goes into the backlog.
    day(c, 3).storyEvents.push({ type: 'dialog', from: 'Y', text: 'Nach 3-4.', at: { case: '3-4' } });
    return loadContent(c);
  }

  it('Rückstand liegt vor den Folgeakten, Folgeakte einer Rückstand-Akte frühestens am Tag nach dem Ablegen, at: { case } einer Rückstand-Akte am Tagesende', () => {
    const c = early();
    const i = events(c, 3).length - 1;
    let s = begin(reach(3, c), 0, c);
    s = solveTop(s, c); // 3-1 at 9:15, past 8:00
    expect(closingDue(c, s)).toBe(true);
    s = goHome(c, s);
    // The event of the Akte in the backlog comes at the end of the day.
    expect(dueDeskEvents(c, s)).toContain(i);
    s = closeEvents(c, s);
    expect(s.backlog.map((b) => b.akteId)).toEqual(['3-2', '3-3', '3-4']);
    s = nextDay(c, s);
    // Day 4: backlog first, then the follow-ups of the day (none: 3-4 was not filed), then day 4.
    expect(s.queue.slice(0, 3)).toEqual(['3-2', '3-3', '3-4']);
    expect(s.queue[3]).toBe(day(raw(), 4).cases[0]);
    s = beginWork(s, c);
    s = solveTop(s, c);
    expect(closingDue(c, s)).toBe(true);
    s = stayLate(c, s);
    s = solveTop(solveTop(s, c), c); // 3-3, 3-4 with Ergänzungsersuchen on day 4
    // 3-4/folge was due on day 4 and comes on day 5 instead.
    expect(s.pendingFollowUps).toContainEqual({ akteId: '3-4/folge', day: 5 });
    expect(s.results.filter((r) => r.from === 3).map((r) => r.akteId)).toEqual(['3-2', '3-3', '3-4']);
  });
});

describe('Der Code kennt keine Figur und keine Uhrzeit (SPEC 11)', () => {
  it('anderer Dienstbeginn, andere Zeit zum Gehen, andere Texte und eine andere lateNote laufen ohne Codeänderung', () => {
    const c = raw();
    c.metagame.clock = { start: '06:00', leave: '07:00', caseTime: 2, followUpTime: 1, ergaenzungTime: 0 };
    c.metagame.closing = { text: 'Schon {time}, {count} übrig.', textOne: 'Schon {time}, eine übrig.', overtime: 'Weiter', home: 'Heim' };
    c.metagame.home = { lateNote: { type: 'note', from: 'Opa', text: 'Der Hund wartet.', keep: 'home' } };
    for (const d of c.days) delete d.caseTime;
    const other = loadContent(c);
    let s = begin(finishPrologue(other, newGame(other)), 0, other);
    expect(formatClock(clockOf(other, s))).toBe('6:00');
    s = solveTop(s, other);
    s = solveTop(s, other);
    expect(formatClock(clockOf(other, s))).toBe('7:00');
    expect(closingDue(other, s)).toBe(true);
    s = work(stayLate(other, s), other);
    s = nextDay(other, s);
    expect(introItems(other, s)[0]!.event).toMatchObject({ from: 'Opa', text: 'Der Hund wartet.' });
    expect(homeNote(other, s)).toMatchObject({ from: 'Opa' });
  });
});

describe('Spielstände (SPEC 9)', () => {
  const store = new MemoryStore();
  const strip = (s: GameState) => {
    const { flags: _f, meters: _m, eventChoices: _e, late: _l, backlog: _b, closingAsked: _c, ...old } = s;
    return old;
  };
  const roundTrip = (s: object) => {
    store.data.clear();
    store.setItem('taxes-please/save/v1', JSON.stringify(s));
    return loadGame(store, content)!;
  };

  it('ein Stand von vor 0.7.0 an Tag 3 und Tag 10 lädt mit leeren Listen', () => {
    for (const d of [3, 10]) {
      const s = roundTrip(strip(reach(d)));
      expect(s).toMatchObject({ day: d, flags: [], late: [], backlog: [], closingAsked: null, meters: { rating: 0, gerri: 0, home: 0 } });
    }
  });

  it('Tag 9 am Tisch: die Karte am Tagesende kommt auch mit einem Stand von vor 0.7.0', () => {
    const after = roundTrip(strip({ ...day9, phase: 'desk' }));
    expect(after.flags).toEqual([]);
    expect(pendingEventCard(content, after)).toBeNull();
    expect(formatClock(clockOf(content, after))).toBe('7:30');
    expect(dueDeskEvents(content, workStack(after))).toEqual([cardIndex]);
  });

  it('Neuladen bei offener Karte zeigt sie wieder, nach der Wahl nicht mehr', () => {
    const open = workStack(begin(day9));
    expect(dueDeskEvents(content, roundTrip(open))).toEqual([cardIndex]);
    const chosen = chooseEvent(content, open, cardIndex, 1);
    const back = roundTrip(chosen);
    expect(dueDeskEvents(content, back)).toEqual([]);
    expect(back.phase).toBe('summary');
    expect(back.eventChoices[CARD]).toBe(1);
  });
});

describe('Loader: Metagame und Bedingungen (SPEC 11)', () => {
  const has = (c: unknown, part: string) => expect(problems(c).some((p) => p.includes(part)), problems(c).join('\n')).toBe(true);

  it('Uhr', () => {
    let c = raw();
    c.metagame.clock.leave = '07:00';
    has(c, 'muss vor clock.leave');
    c = raw();
    c.metagame.clock.start = '07:20';
    has(c, 'metagame.clock.start');
    c = raw();
    day(c, 2).caseTime = 0;
    has(c, 'Tag 2, caseTime');
    c = raw();
    delete c.metagame;
    has(c, 'metagame fehlt');
  });

  it('Ereigniskarte', () => {
    let c = raw();
    const card = () => day(c, 9).storyEvents.find((e: any) => e.type === 'event');
    card().options[0].effects.time = 1;
    has(c, 'effects.time');
    c = raw();
    card().options.splice(1);
    has(c, 'mindestens zwei Optionen');
    c = raw();
    day(c, 10).storyEvents.splice(2, 0, clone(card()));
    has(c, `Ereignis-ID doppelt: ${CARD}`);
  });

  it('closing und lateNote', () => {
    let c = raw();
    c.metagame.closing.text += ' {stunde}';
    has(c, 'closing.text hat den unbekannten Platzhalter {stunde}');
    c = raw();
    c.metagame.home = { lateNote: { type: 'note', from: 'X', text: 'Spät.' } };
    has(c, 'home.lateNote braucht keep „home“');
    c = raw();
    day(c, 6).storyEvents[0].keep = 'home';
    has(c, 'Tag 6, storyEvents.0');
  });

  it('Bedingungen', () => {
    const cond = (d: number, i: number, condition: unknown) => {
      const c = raw();
      day(c, d).storyEvents[i].condition = condition;
      return c;
    };
    has(cond(9, 1, { flag: 'nirgends' }), 'Merker „nirgends“ wird vorher von keiner Ereigniskarte gesetzt');
    has(cond(6, 0, { case: '7-1', stamp: 'bescheid' }), 'Akte 7-1 kommt erst an Tag 7');
    has(cond(6, 0, { case: '6-1', stamp: 'bescheid' }), 'Akte 6-1 ist zum Zeitpunkt des Ereignisses noch nicht abgelegt');
    expect(problems(cond(7, 1, { case: '6-1', stamp: 'bescheid' }))).toEqual([]);
    has(cond(6, 0, { late: 6 }), 'late nennt Tag 6');
    has(cond(6, 0, { late: 8 }), 'late nennt Tag 8');
    has(cond(6, 0, { all: [] }), 'all darf nicht leer sein');
    has(cond(6, 0, { sometimes: true }), 'Tag 6, storyEvents.0');
    has(cond(4, 1, { late: 3 }), 'Tag 4, storyEvents.1');
    has(cond(6, 0, { answered: 'q1' }), 'Frage q1 hängt erst ab Tag 7');
  });
});

describe('Uhrzeit-Format', () => {
  it('H:MM ohne führende Null, Viertelstunden', () => {
    expect(formatClock(quartersOf('07:30'))).toBe('7:30');
    expect(formatClock(quartersOf('16:00') + 1)).toBe('16:15');
  });
});
