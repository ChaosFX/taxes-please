import { describe, expect, it } from 'vitest';
import { correctAnswer } from '../../src/core/evaluate';
import { applyStamp, drawNext, enterAmount, fileCurrent, markDeliverySeen, newGame, rememberCodexPlace, seeBoard, type GameState } from '../../src/core/game';
import { dayEnds } from '../../src/core/dayends';
import { ContentError, getAkte, loadContentFiles } from '../../src/core/loader';
import { clockOf, lightLevel, lightOf, quartersOf } from '../../src/core/metagame';
import { loadGame, saveGame } from '../../src/core/save';
import type { Content } from '../../src/core/types';
import { MemoryStore, begin, clone, rawContentFiles, fixtureContent, settle } from './helpers';

/*
 * Licht nach der Uhr (SPEC 3, `light`; SPEC 7.10; SPEC 11, Wiener Noir).
 * The expected levels follow from the curve in the test, not from the code.
 */

const content = fixtureContent();
const q = quartersOf;

/** The real content with another light curve (or none). */
function withLight(light: unknown): Content {
  const files = rawContentFiles().map((f) => clone(f));
  const data = files[0]!.data as any;
  if (light === undefined) delete data.metagame.light;
  else data.metagame.light = light;
  return loadContentFiles(files);
}

function problems(light: unknown): string[] {
  try {
    withLight(light);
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

describe('Lichtstufe (SPEC 3, light)', () => {
  const c = withLight([['08:00', 0.5], ['12:00', 0.5], ['14:00', 1.5], ['18:00', 2]]);

  it('vor dem ersten Stützpunkt gilt dessen Stufe', () => {
    expect(lightLevel(c, q('07:00'))).toBe(0.5);
    expect(lightLevel(c, 0)).toBe(0.5);
  });

  it('genau auf einem Stützpunkt seine Stufe', () => {
    expect(lightLevel(c, q('08:00'))).toBe(0.5);
    expect(lightLevel(c, q('12:00'))).toBe(0.5);
    expect(lightLevel(c, q('14:00'))).toBe(1.5);
    expect(lightLevel(c, q('18:00'))).toBe(2);
  });

  it('zwischen zwei Stützpunkten linear', () => {
    expect(lightLevel(c, q('13:00'))).toBeCloseTo(1);
    expect(lightLevel(c, q('12:30'))).toBeCloseTo(0.75);
    expect(lightLevel(c, q('16:00'))).toBeCloseTo(1.75);
  });

  it('nach dem letzten Stützpunkt dessen Stufe', () => {
    expect(lightLevel(c, q('20:00'))).toBe(2);
    expect(lightLevel(c, 95)).toBe(2);
  });

  it('ohne light immer 0', () => {
    const none = withLight(undefined);
    for (const t of [0, q('07:30'), q('14:00'), q('23:45')]) expect(lightLevel(none, t)).toBe(0);
  });

  it('der Code kennt keine Lichtzeiten: eine andere Kurve ändert die Stufe ohne Codeänderung', () => {
    const t = q('11:00');
    expect(lightLevel(content, t)).toBe(0);
    expect(lightLevel(withLight([['07:00', 2], ['12:00', 1]]), t)).toBeCloseTo(1.2);
    expect(lightLevel(withLight([['10:00', 0], ['10:15', 2]]), t)).toBe(2);
  });

  it('die Stufe hängt nur von der Uhr ab: Kodex, Zoom, Rechner, Kalender und Pinnwand ändern sie nicht, Ablegen schon', () => {
    let s = settle(content, begin(content, newGame(content)));
    const before = lightOf(content, s);
    s = drawNext(s, content);
    s = rememberCodexPlace(s, 'R1');
    s = markDeliverySeen(s, 1);
    s = seeBoard(content, s);
    s = enterAmount(s, 'x', '12');
    expect(lightOf(content, s)).toBe(before);
    // Filing moves the clock; the whole day ends past 11:00, where the April curve starts to rise.
    const a = correctAnswer(getAkte(content, s.current!.akteId));
    s = settle(content, fileCurrent(content, applyStamp(content, s, a.stamp!, a.inquiry)));
    for (let i = 0; i < 10 && s.phase === 'desk'; i++) s = settle(content, solveTop(s));
    expect(lightOf(content, s)).toBe(lightLevel(content, clockOf(content, s), s.day));
    expect(lightOf(content, s)).toBeGreaterThan(before);
  });
});

describe('Loader: light (SPEC 3)', () => {
  it('die Kurve des Inhalts lädt ohne Befund', () => {
    expect(content.metagames![0]!.metagame.light?.length).toBeGreaterThanOrEqual(2);
  });

  it('ein Stützpunkt allein', () => {
    expect(problems([['07:30', 0]]).join('\n')).toMatch(/mindestens zwei Stützpunkte/);
  });

  it('Uhrzeit nicht auf einer Viertelstunde', () => {
    expect(problems([['07:30', 0], ['11:10', 1]]).join('\n')).toMatch(/Viertelstunde/);
  });

  it('Uhrzeiten nicht aufsteigend', () => {
    expect(problems([['11:00', 0], ['07:30', 1]]).join('\n')).toMatch(/streng aufsteigend/);
    expect(problems([['11:00', 0], ['11:00', 1]]).join('\n')).toMatch(/streng aufsteigend/);
  });

  it('Stufe unter 0 oder über 2', () => {
    expect(problems([['07:30', -0.1], ['11:00', 1]]).join('\n')).toMatch(/mindestens 0/);
    expect(problems([['07:30', 0], ['11:00', 2.5]]).join('\n')).toMatch(/höchstens 2/);
  });
});

describe('Inhaltsbericht und Spielstand', () => {
  it('der Inhaltsbericht nennt je Tag die Lichtstufe am Tagesende', () => {
    for (const d of dayEnds(content)) {
      expect(d.light).toBe(lightLevel(content, d.end, d.day));
      for (const o of d.options ?? []) expect(o.light).toBe(lightLevel(content, o.end, o.day));
    }
  });

  it('ein Spielstand von 0.7.0 lädt und zeigt die Stufe passend zur gespeicherten Uhrzeit', () => {
    let s = settle(content, begin(content, newGame(content)));
    for (let i = 0; i < 10 && s.phase === 'desk'; i++) s = settle(content, solveTop(s));
    expect(lightOf(content, s)).toBeGreaterThan(0);
    const store = new MemoryStore();
    saveGame(store, s);
    // The save format of 0.7.0 is unchanged: no light field is stored.
    expect(store.getItem('taxes-please-save') ?? [...store.data.values()][0]).not.toMatch(/light/);
    const loaded = loadGame(store, content)!;
    expect(clockOf(content, loaded)).toBe(clockOf(content, s));
    expect(lightOf(content, loaded)).toBe(lightLevel(content, clockOf(content, s), s.day));
  });
});
