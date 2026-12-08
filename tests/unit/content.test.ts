import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { caseToAkte, followUpToAkte, rulesOf } from '../../src/core/loader';
import { conditionMet } from '../../src/core/metagame';
import type { Standing } from '../../src/core/evening';
import type { Akte, Case } from '../../src/core/types';
import { realContent } from './helpers';

/** Content validation against the real JSON in content/. */
describe('Inhalt content/*.json', () => {
  const content = realContent();
  const scheduledDay = (caseId: string) => content.days.find((d) => d.cases.includes(caseId))!.day;
  const ruleDay = (id: string) => content.rules.find((r) => r.id === id)!.day;
  const akten = (k: Case): [Akte, number][] => [
    [caseToAkte(k), scheduledDay(k.id)],
    ...(k.followUp ? ([[followUpToAkte(k), k.followUp.arrivesOnDay]] as [Akte, number][]) : []),
  ];

  it('lädt ohne Fehler: ganzer Akt I', () => {
    expect(content.meta.akt).toBe(1);
    expect(content.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(content.cases).toHaveLength(48);
    expect(content.cases.filter((k) => k.followUp)).toHaveLength(6);
    expect(content.rules).toHaveLength(54);
    expect(content.rules.filter((r) => r.hint).map((r) => r.id)).toHaveLength(5);
  });

  it.each(content.cases.map((k) => [k.id, k] as const))(
    'Akte %s: alle referenzierten Regeln sind spätestens am Tag der Akte freigeschaltet (Folgeakte: Tag des Eintreffens)',
    (_id, k) => {
      for (const [akte, day] of akten(k)) {
        for (const r of rulesOf(akte)) expect(ruleDay(r), `${akte.id}, Regel ${r}`).toBeLessThanOrEqual(day);
      }
    },
  );

  it.each(content.cases.map((k) => [k.id, k] as const))(
    'Akte %s: jede Position und Entscheidung hat eine explanation und mindestens eine Regel',
    (_id, k) => {
      for (const [akte] of akten(k)) {
        const items: { explanation: string; rules: string[] }[] =
          akte.kind.type === 'werbungskosten' ? akte.kind.positions : akte.kind.type === 'steuerpflicht' ? [akte.kind.decision] : akte.kind.decisions;
        expect(items.length).toBeGreaterThan(0);
        for (const it of items) {
          expect(it.explanation.trim().length, akte.id).toBeGreaterThan(0);
          expect(it.rules.length, akte.id).toBeGreaterThan(0);
        }
      }
    },
  );

  it('jede Akte ist mit dem an ihrem Tag verfügbaren Stempel lösbar', () => {
    for (const k of content.cases) {
      for (const [akte, day] of akten(k)) {
        expect(content.days.find((d) => d.day === day)!.stamps, akte.id).toContain(akte.correctStamp);
      }
    }
  });

  it('Folgeakten kommen an Tag 4, 5, 6, 7, 8 und 10', () => {
    const days = content.cases.flatMap((k) => (k.followUp ? [k.followUp.arrivesOnDay] : [])).sort((a, b) => a - b);
    expect(days).toEqual([4, 5, 6, 7, 8, 10]);
  });

  it('Rechner wird an Tag 8 freigeschaltet, Akt I endet an Tag 10', () => {
    const unlock = content.days.find((d) => d.storyEvents.some((e) => e.type === 'unlock' && e.feature === 'calculator'));
    expect(unlock?.day).toBe(8);
    const end = content.days.find((d) => d.storyEvents.some((e) => e.type === 'actSummary'));
    expect(end?.day).toBe(10);
  });

  it('Akte 2-2, Tageszeitung verweist auf R3 und R5', () => {
    const k = content.cases.find((c) => c.id === '2-2')!;
    expect(k.type === 'werbungskosten' && k.positions[1]!.rules).toEqual(['R3', 'R5']);
  });
});

describe('Neubau Akt I (SPEC 11, akt1 0.8.0)', () => {
  const content = realContent();
  const dir = join(__dirname, '..', '..', 'content');

  it('kein Spieltext nennt Sedlak, Gerri, Johanna, Mia oder den Kindergarten (alle Inhaltsdateien)', () => {
    const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const f of files) {
      const text = readFileSync(join(dir, f), 'utf8');
      for (const word of [/Sedlak/, /Gerri/, /Johanna/, /\bMia\b/, /Kindergarten/]) expect(text, `${f}: ${word}`).not.toMatch(word);
    }
  });

  it('alle zehn Tage haben einen Abend mit Beisl', () => {
    expect(content.days.filter((d) => d.evening?.beisl).map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  const state = { results: [], flags: [], late: [], board: { placed: {}, pinned: [], seenClues: [], seenAnswers: [], misses: 0 } };
  const now = (...leaks: string[]): Standing => ({ trust: {}, leaks: leaks.map((id) => ({ id, day: 7, slot: '16:00' })), breaches: 0, hunches: [] });

  it('Z1: der Zettel nach der Folgeakte 7-3 an Tag 8 kommt nur mit M3', () => {
    const z1 = content.days.find((d) => d.day === 8)!.storyEvents.find((e) => e.type === 'note' && 'at' in e && typeof e.at === 'object')!;
    const cond = 'condition' in z1 ? z1.condition : undefined;
    expect(cond).toBeDefined();
    const filed = { ...state, results: [{ akteId: '7-3', day: 7, answer: { positions: {}, stamp: 'ergaenzung' as const }, errors: [] }] };
    expect(conditionMet(content, filed, cond, now('M3'))).toBe(true);
    expect(conditionMet(content, filed, cond, now('M1', 'M2'))).toBe(false);
  });

  it('Z2: Schmähtandlers Knoten a an Tag 8 nur mit M1 oder M2, sonst a2', () => {
    const talk = content.days.find((d) => d.day === 8)!.evening!.beisl!.talks.find((t) => t.id === 't8-schmaehtandler')!;
    expect(talk.start).toBe('a');
    const a = talk.nodes.a!;
    expect(a.skipTo).toBe('a2');
    // The node is skipped (to a2) when its condition holds.
    expect(conditionMet(content, state, a.skip, now('M1'))).toBe(false);
    expect(conditionMet(content, state, a.skip, now('M2'))).toBe(false);
    expect(conditionMet(content, state, a.skip, now('M3', 'M4'))).toBe(true);
  });
});
