import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCENTS, FAMILIES, RADIUS, ROOM, SHADOWS, SPACING, STOPS, contrast, formatColor, lightVars, parseColor, roomRgba, type RoomToken } from '../../src/ui/palette';

/*
 * Palette „Wiener Noir“ (SPEC 7.10, SPEC 11): the values in src/ui are those of
 * the design tokens, mixing between the stops, contrast in every light.
 */

const tokens = JSON.parse(readFileSync(join(__dirname, '..', '..', 'auftraege', '09-wiener-noir-tokens.json'), 'utf8'));
const byName = (list: { name: string; value: unknown }[]) => Object.fromEntries(list.map((t) => [t.name, t.value]));

describe('Werte wie in 09-wiener-noir-tokens.json', () => {
  const colours = byName(tokens.color.tokens);

  it('Raumfarben und Akzente', () => {
    const room = Object.fromEntries(Object.entries(colours).filter(([, v]) => typeof v === 'object'));
    const accents = Object.fromEntries(Object.entries(colours).filter(([, v]) => typeof v === 'string'));
    expect(ROOM).toEqual(room);
    expect(ACCENTS).toEqual(accents);
  });

  it('die gemischten Raumfarben sind genau die aus SPEC 7.10', () => {
    expect(Object.keys(ROOM).sort()).toEqual(
      ['room', 'wall', 'window', 'wood-1', 'wood-2', 'pad', 'pad-edge', 'paper', 'paper-shade', 'manila', 'ink', 'ink-muted', 'label-wood', 'lamp-glow', 'window-light', 'vignette'].sort(),
    );
    expect(tokens.color.themes.map((t: { id: string }) => t.id)).toEqual(STOPS);
  });

  it('Schatten, Schriften, Abstände, Radien', () => {
    expect(SHADOWS).toEqual(byName(tokens.shadow.tokens));
    expect(FAMILIES).toEqual(tokens.type.families);
    expect(SPACING).toEqual(byName(tokens.spacing.tokens));
    expect(RADIUS).toEqual(byName(tokens.radius.tokens));
  });
});

describe('Mischen nach Lichtstufe (SPEC 7.10)', () => {
  const rooms = Object.keys(ROOM) as RoomToken[];
  const norm = (c: string) => formatColor(parseColor(c));

  it('Stufe 0, 1 und 2 ergeben genau die Stützpunkte', () => {
    STOPS.forEach((stop, level) => {
      const v = lightVars(level);
      for (const k of rooms) expect(v[k], `${k} bei ${level}`).toBe(norm(ROOM[k][stop]));
      expect(v['shadow-paper']).toBe(SHADOWS['shadow-paper'][stop]);
      expect(v['shadow-lifted']).toBe(SHADOWS['shadow-lifted'][stop]);
    });
  });

  it('0,5 und 1,5 ergeben den Mittelwert je Kanal und Deckkraft', () => {
    for (const k of rooms) {
      for (const [level, a, b] of [[0.5, 'morgen', 'lampe'], [1.5, 'lampe', 'nacht']] as const) {
        const x = parseColor(ROOM[k][a]);
        const y = parseColor(ROOM[k][b]);
        const m = roomRgba(k, level);
        for (let i = 0; i < 4; i++) expect(m[i], `${k} bei ${level}, Kanal ${i}`).toBeCloseTo((x[i]! + y[i]!) / 2, 6);
      }
    }
  });

  it('außerhalb von 0 bis 2 gelten die Randwerte', () => {
    expect(lightVars(-1)).toEqual(lightVars(0));
    expect(lightVars(3)).toEqual(lightVars(2));
  });

  it('Schatten nehmen die nächstgelegene Stufe', () => {
    expect(lightVars(0.4)['shadow-paper']).toBe(SHADOWS['shadow-paper'].morgen);
    expect(lightVars(0.6)['shadow-paper']).toBe(SHADOWS['shadow-paper'].lampe);
    expect(lightVars(1.6)['shadow-lifted']).toBe(SHADOWS['shadow-lifted'].nacht);
  });

  it('Akzentfarben ändern sich nie: sie werden nicht gemischt', () => {
    for (let level = 0; level <= 2; level += 0.25) {
      const v = lightVars(level) as Record<string, string>;
      for (const k of Object.keys(ACCENTS)) expect(v[k]).toBeUndefined();
    }
  });
});

describe('Kontrast in jeder Lichtstufe (SPEC 7.10, SPEC 11)', () => {
  const pairs: [RoomToken, RoomToken][] = [
    ['ink', 'paper'],
    ['ink-muted', 'paper'],
    ['label-wood', 'wood-2'],
  ];
  for (const [fg, bg] of pairs) {
    it(`${fg} auf ${bg} von Stufe 0 bis 2 in Schritten von 0,1 mindestens 4,5:1`, () => {
      for (let i = 0; i <= 20; i++) {
        const level = i / 10;
        const ratio = contrast(roomRgba(fg, level), roomRgba(bg, level));
        expect(ratio, `Stufe ${level}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
