import { describe, expect, it } from 'vitest';
import { correctAnswer } from '../../src/core/evaluate';
import {
  advanceDay,
  applyStamp,
  beginWork,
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
  pendingEventCard,
  rememberCodexPlace,
  seeBoard,
  showDeskEvent,
  stayLate,
  type GameState,
} from '../../src/core/game';
import { clueKey } from '../../src/core/board';
import { dayEnds } from '../../src/core/dayends';
import { ContentError, getAkte, loadContent } from '../../src/core/loader';
import { clockOf, conditionMet, formatClock, quartersOf } from '../../src/core/metagame';
import { loadGame, saveGame } from '../../src/core/save';
import type { Content } from '../../src/core/types';
import { MemoryStore, clone, rawContentFiles, realContent, nextDay } from './helpers';

const content = realContent();
const raw = () => clone(rawContentFiles()[0]!.data) as any;
const day = (c: any, n: number) => c.days.find((x: any) => x.day === n);
const CARD = 'e-tag9-gerri';
const events = (c: Content, d: number) => dayInfo(c, d).storyEvents;
const gerriLine = events(content, 10).findIndex((e) => 'condition' in e && e.condition !== undefined);
const lateNote = content.metagames![0]!.metagame.home!.lateNote!;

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

/** Closes the story events due at the desk (not event cards). */
function closeEvents(c: Content, s: GameState): GameState {
  for (let due = dueDeskEvents(c, s)[0]; due !== undefined; due = dueDeskEvents(c, s)[0]) s = showDeskEvent(c, s, due);
  return s;
}

/** Plays the desk until the summary, or until the question at closing time comes. */
function work(s: GameState, c: Content = content): GameState {
  for (let n = 0; n < 100 && s.phase === 'desk'; n++) {
    s = closeEvents(c, s);
    if (s.phase !== 'desk' || closingDue(c, s)) return s;
    s = solveTop(s, c);
  }
  return s;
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
  it('wer richtig spielt und an Tag 9 Option 1 wählt, ist nie zu spät und wird nie gefragt; Tagesenden wie im Inhaltsbericht', () => {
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
    expect(ends).toEqual({ 1: '14:15', 2: '14:30', 3: '14:30', 4: '14:15', 5: '15:00', 6: '14:15', 7: '14:15', 8: '14:15', 9: '15:30', 10: '15:00' });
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
    while (t.queue[0] !== '9-6') t = solveTop(closeEvents(content, t));
    const before = clockOf(content, t);
    t = solveTop(t);
    expect(clockOf(content, t) - before).toBe(2);
  });
});

describe('Ereigniskarte und Dienstschluss an Tag 9 (SPEC 4c, 4d, 11)', () => {
  it('die Karte hält den Tag an, bis gewählt ist; die Wahl ist endgültig', () => {
    let s = finishPrologue(content, day9);
    const card = pendingEventCard(content, s)!;
    expect(events(content, 9)[card]).toMatchObject({ type: 'event', id: CARD });
    expect(beginWork(s, content)).toBe(s);
    s = chooseEvent(content, s, card, 1);
    expect(s.eventChoices[CARD]).toBe(1);
    expect(s.meters).toEqual({ rating: 0, gerri: -1, home: -1 });
    expect(chooseEvent(content, s, card, 0)).toBe(s);
    expect(formatClock(clockOf(content, s))).toBe('8:30');
    expect(beginWork(s, content).phase).toBe('desk');
  });

  it('Option 2: nach 9-5 kommt die Frage um 16:00 mit einer Akte; Bleiben macht Tag 9 zu spät, an Tag 10 kommt lateNote und die neue Zeichnung', () => {
    let s = work(begin(day9, 1));
    expect(closingDue(content, s)).toBe(true);
    expect(s.results.at(-1)!.akteId).toBe('9-5');
    // Auftrag 10: 16:00 instead of 16:15, the Ergänzungsersuchen at 9-2 costs no time any more.
    expect(formatClock(clockOf(content, s))).toBe('16:00');
    expect(s.queue).toEqual(['9-6']);
    expect(drawNext(s, content)).toBe(s);
    s = stayLate(content, s);
    expect(s.late).toEqual([9]);
    expect(closingDue(content, s)).toBe(false);
    s = work(s);
    expect(s.phase).toBe('summary');
    expect(formatClock(clockOf(content, s))).toBe('16:30');
    s = advanceDay(content, s);
    const items = introItems(content, s);
    expect(items[0]).toEqual({ index: null, event: lateNote });
    expect(items.some((it) => it.index === gerriLine)).toBe(false);
    expect(homeNote(content, s)).toEqual(lateNote);
  });

  it('Option 2, Gehen: 9-6 liegt an Tag 10 ganz oben vor 9-2/folge, Tag 9 pünktlich, kein lateNote, 9-6 wird an Tag 10 bewertet', () => {
    let s = goHome(content, work(begin(day9, 1)));
    expect(s.phase).toBe('summary');
    expect(s.late).toEqual([]);
    expect(s.backlog).toEqual([{ akteId: '9-6', day: 9 }]);
    expect(formatClock(clockOf(content, s))).toBe('16:00');
    s = advanceDay(content, s);
    expect(s.queue.slice(0, 2)).toEqual(['9-6', '9-2/folge']);
    expect(s.backlog).toHaveLength(1);
    expect(introItems(content, s)[0]!.event.type).not.toBe('note');
    s = solveTop(beginWork(s, content));
    expect(s.results.at(-1)).toMatchObject({ akteId: '9-6', day: 10, from: 9 });
    expect(s.backlog).toEqual([]);
    // Its time is the one it had on day 9 (Case.time).
    expect(formatClock(clockOf(content, s))).toBe('8:00');
  });

  it('Gerris Satz mit condition erscheint an Tag 10 nur nach Option 1', () => {
    const with1 = advanceDay(content, work(begin(day9, 0)));
    const with2 = advanceDay(content, goHome(content, work(begin(day9, 1))));
    expect(introItems(content, with1).some((it) => it.index === gerriLine)).toBe(true);
    expect(introItems(content, with2).some((it) => it.index === gerriLine)).toBe(false);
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
    s = advanceDay(content, s);
    expect(s.phase).toBe('actEnd');
    expect(s.backlog).toHaveLength(left);
    expect(continueAfterAct(content, s)).toBe(s);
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
    // Gerri speaks after 3-4; 3-4 goes into the backlog.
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
    s = advanceDay(c, s);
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
    c.metagame.home.lateNote = { type: 'note', from: 'Opa', text: 'Der Hund wartet.', keep: 'home' };
    for (const d of c.days) delete d.caseTime;
    const other = loadContent(c);
    let s = begin(finishPrologue(other, newGame(other)), 0, other);
    expect(formatClock(clockOf(other, s))).toBe('6:00');
    s = solveTop(s, other);
    s = solveTop(s, other);
    expect(formatClock(clockOf(other, s))).toBe('7:00');
    expect(closingDue(other, s)).toBe(true);
    s = work(stayLate(other, s), other);
    s = advanceDay(other, s);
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

  it('Tag 9 vor der Tageskarte: die Karte kommt; nach der Tageskarte: übersprungen, keine Merker', () => {
    const before = roundTrip(strip(finishPrologue(content, day9)));
    expect(pendingEventCard(content, before)).not.toBeNull();
    const after = roundTrip(strip({ ...day9, phase: 'desk' }));
    expect(after.eventChoices).toEqual({ [CARD]: null });
    expect(after.flags).toEqual([]);
    expect(dueDeskEvents(content, after)).toEqual([]);
    expect(formatClock(clockOf(content, after))).toBe('7:30');
  });

  it('Neuladen bei offener Karte und offener Frage zeigt sie wieder, nach der Wahl nicht mehr', () => {
    const open = finishPrologue(content, day9);
    expect(pendingEventCard(content, roundTrip(open))).not.toBeNull();
    const chosen = chooseEvent(content, open, pendingEventCard(content, open)!, 1);
    expect(pendingEventCard(content, roundTrip(chosen))).toBeNull();
    const asking = work(beginWork(chosen, content));
    saveGame(store, asking);
    expect(closingDue(content, loadGame(store, content)!)).toBe(true);
    saveGame(store, stayLate(content, asking));
    expect(closingDue(content, loadGame(store, content)!)).toBe(false);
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
    has(c, 'Ereignis-ID doppelt: e-tag9-gerri');
  });

  it('closing und lateNote', () => {
    let c = raw();
    c.metagame.closing.text += ' {stunde}';
    has(c, 'closing.text hat den unbekannten Platzhalter {stunde}');
    c = raw();
    delete c.metagame.home.lateNote.keep;
    has(c, 'home.lateNote braucht keep „home“');
    c = raw();
    day(c, 3).storyEvents[0].keep = 'home';
    has(c, 'Tag 3, storyEvents.0');
  });

  it('Bedingungen', () => {
    const cond = (d: number, i: number, condition: unknown) => {
      const c = raw();
      day(c, d).storyEvents[i].condition = condition;
      return c;
    };
    has(cond(9, 2, { flag: 'gerriHilfe' }), 'Merker „gerriHilfe“ wird vorher von keiner Ereigniskarte gesetzt');
    has(cond(3, 0, { case: '4-1', stamp: 'bescheid' }), 'Akte 4-1 kommt erst an Tag 4');
    has(cond(3, 0, { case: '3-1', stamp: 'bescheid' }), 'Akte 3-1 ist zum Zeitpunkt des Ereignisses noch nicht abgelegt');
    expect(problems(cond(4, 0, { case: '3-1', stamp: 'bescheid' }))).toEqual([]);
    has(cond(3, 0, { late: 3 }), 'late nennt Tag 3');
    has(cond(3, 0, { late: 5 }), 'late nennt Tag 5');
    has(cond(3, 0, { all: [] }), 'all darf nicht leer sein');
    has(cond(3, 0, { sometimes: true }), 'Tag 3, storyEvents.0');
    has(cond(4, 2, { late: 3 }), 'Tag 4, storyEvents.2');
    has(cond(3, 0, { answered: 'q1' }), 'Frage q1 hängt erst ab Tag 7');
  });
});

describe('Uhrzeit-Format', () => {
  it('H:MM ohne führende Null, Viertelstunden', () => {
    expect(formatClock(quartersOf('07:30'))).toBe('7:30');
    expect(formatClock(quartersOf('16:00') + 1)).toBe('16:15');
  });
});
