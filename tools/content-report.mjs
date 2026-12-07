#!/usr/bin/env node
/**
 * Inhaltsbericht (SPEC 10.5): für alle Inhaltsdateien je Tag Akten, Regeln und
 * Fragen, dazu jeder Text mit `provisional: true` mit Tag und Fundort. Für
 * Autoren im Chat-Projekt; läuft ohne Browser: `npm run content:report`.
 * Ab SPEC 0.7.0 zusätzlich je Tag das Tagesende bei richtiger Lösung (je
 * Option einer Ereigniskarte), berechnet mit `src/core` selbst, und die
 * Bedingungen der Story-Ereignisse. Ab 0.8.0 auch die Lichtkurve und die
 * Lichtstufe am Tagesende. Ab 0.9.0 je Tag mit Abend: Art, Ankunft im Beisl
 * (normal und ausgeschlafen), Anwesenheit je Platz, Gespräche, Ahnungen und
 * Mosaik-IDs, dazu die vorläufigen Texte der Abende. Gerechnet wird jeder Abend
 * mit „Beisl“ und ohne fünftes Achterl, also ohne „ausgeschlafen“ und Kater.
 * Ab 0.9.2 wird ohne Fehler gespielt: jede Bedingung `errors` ist erfüllt, die
 * Fassungen für mehr Fehler stehen nur in der Liste der Bedingungen.
 */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'rolldown';

/** `src/core` gebündelt, damit der Bericht genau so rechnet wie das Spiel (zod bleibt extern). */
const root = join(import.meta.dirname, '..');
const cacheDir = join(root, 'node_modules', '.cache', 'content-report');
mkdirSync(cacheDir, { recursive: true });
const coreFile = join(cacheDir, 'core.mjs');
await build({ input: join(root, 'src', 'core', 'index.ts'), external: ['zod'], output: { file: coreFile, format: 'esm' }, logLevel: 'silent' });
const core = await import(`${pathToFileURL(coreFile).href}?t=${Date.now()}`);

const dir = join(import.meta.dirname, '..', 'content');
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.json') && f !== 'ui.json' && f !== 'kalender.json')
  .sort();

const out = [];
const provisional = [];
/** Content as the game loads it: day ends need the whole act. */
const content = core.loadContentFiles(files.map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name), 'utf8')) })));
const ends = new Map(core.dayEnds(content).map((d) => [d.day, d]));
/** Light level with a decimal comma (SPEC 7.10). */
const lightText = (l) => (Math.round(l * 100) / 100).toLocaleString('de-AT');
const endText = (e) =>
  `${core.formatClock(e.end)}${e.late ? ' (nach Dienstschluss)' : ''}, Lichtstufe ${lightText(e.light)}${e.arrival === undefined ? '' : `, Ankunft im Beisl ${e.arrival ?? 'zu spät'}`}`;
/** A condition in short (SPEC 3, Bedingungen). */
const cond = (c) =>
  'flag' in c ? `Merker ${c.flag}`
  : 'stamp' in c ? `Akte ${c.case} mit ${c.stamp}`
  : 'answered' in c ? `Frage ${c.answered} beantwortet`
  : 'late' in c ? `zu spät an Tag ${c.late}`
  : 'trust' in c ? `Vertrauen ${c.trust[0]} ≥ ${String(c.trust[1]).replace('.', ',')}`
  : 'leak' in c ? `Mosaikstein ${c.leak}`
  : 'hunch' in c ? `Ahnung ${c.hunch}`
  : 'evening' in c ? `im Beisl an Tag ${c.evening}`
  : 'errors' in c ? `Fehler an Tag ${c.errors.days[0]} bis ${c.errors.days[1]} höchstens ${c.errors.max}`
  : 'slot' in c ? `Platz ${c.slot}`
  : 'listening' in c ? (c.listening ? 'Hut eines Zuhörers hängt' : 'kein Hut eines Zuhörers')
  : 'loose' in c ? (c.loose ? 'fünftes Achterl' : 'ohne fünftes Achterl')
  : 'not' in c ? `nicht (${cond(c.not)})`
  : 'all' in c ? `alle (${c.all.map(cond).join('; ')})`
  : `eine von (${c.any.map(cond).join('; ')})`;
const short = (s, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
/** When in the day an event appears (SPEC 3, `at`). */
const moment = (at) => (at === undefined || at === 'start' ? 'Tagesbeginn' : at === 'end' ? 'Tagesende' : `nach Akte ${at.case}`);

for (const name of files) {
  const data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
  out.push(`# ${name} ${data.meta?.version ?? '?'}`, '');
  (data.prologue ?? []).forEach((p, i) => {
    out.push(`Vorspann ${i + 1}${p.title ? `: ${p.title}` : ''}`);
    if (p.provisional) provisional.push(`Vorspann ${i + 1}${p.title ? ` (${p.title})` : ''}: ${short(p.text)}`);
  });
  if (data.prologue?.length) out.push('');
  if (data.metagame) {
    const c = data.metagame.clock;
    out.push(
      `Uhr: Dienstbeginn ${c.start}${c.startRested ? ` (ausgeschlafen ${c.startRested})` : ''}, Gehen ${c.leave}, je Akte ${c.caseTime}, je Folgeakte ${c.followUpTime}, ` +
        `nötiges Ergänzungsersuchen +${c.ergaenzungTime}, unnötiges +${c.unnecessaryErgaenzungTime ?? c.ergaenzungTime}, Kater +${c.hangoverTime ?? 0} (Viertelstunden)`,
    );
    const b = data.metagame.beisl;
    if (b) {
      out.push(
        `Beisl: Heimweg ${b.commute}, Plätze ${b.slots.join(', ')}, Schluss ${b.close}, Phasen ${b.phases.map((p) => `${p.from} ${p.label}`).join(', ')}, ` +
          `${b.glasses} Achterl${b.fifth ? `, fünftes als Angebot von ${b.fifth.from}` : ''}`,
      );
      if (b.provisional) provisional.push(`metagame.beisl.newspaper: ${short(b.newspaper)}`);
      if (b.fifth?.provisional) provisional.push(`metagame.beisl.fifth: ${short(b.fifth.text)}`);
    }
    const light = data.metagame.light;
    out.push(light ? `Licht: ${light.map(([t, l]) => `${t} Stufe ${lightText(l)}`).join(', ')}` : 'Licht: keine Kurve (immer Stufe 0)', '');
    if (data.metagame.closing.provisional) provisional.push(`metagame.closing: ${short(data.metagame.closing.text)}`);
    const late = data.metagame.home?.lateNote;
    if (late?.provisional) provisional.push(`metagame.home.lateNote: ${short(late.text)}`);
  }
  for (const f of data.figures ?? []) {
    out.push(`Figur ${f.id}: ${f.name}, ${f.role}, Vertrauen ab ${String(f.trust).replace('.', ',')}${f.hat ? `, Hut ${f.hat.shape}` : ''}${f.listens ? ', hört mit' : ''}`);
    if (f.provisional) provisional.push(`Figur ${f.id}${f.busy ? `, busy: ${short(f.busy)}` : ''}`);
  }
  for (const h of data.hunches ?? []) {
    out.push(`Ahnung ${h.id} von ${h.from}: ${short(h.text)}`);
    if (h.provisional) provisional.push(`Ahnung ${h.id}: ${short(h.text)}`);
  }
  if ((data.figures ?? []).length || (data.hunches ?? []).length) out.push('');
  const rules = data.rules ?? [];
  for (const d of [...(data.days ?? [])].sort((a, b) => a.day - b.day)) {
    const dayRules = rules.filter((r) => r.day === d.day).map((r) => r.id);
    const questions = (d.questions ?? []).map((q) => q.id + (q.after ? ` (nach ${q.after})` : ''));
    out.push(`Tag ${d.day}`);
    out.push(`  Akten:  ${d.cases.length ? d.cases.join(', ') : '–'}`);
    out.push(`  Regeln: ${dayRules.length ? dayRules.join(', ') : '–'}`);
    out.push(`  Fragen: ${questions.length ? questions.join(', ') : '–'}`);
    const later = d.storyEvents.flatMap((e, i) => (e.at !== undefined && e.at !== 'start' ? [`${i} ${e.type} (${moment(e.at)})`] : []));
    if (later.length) out.push(`  Im Lauf des Tages: ${later.join(', ')}`);
    const end = ends.get(d.day);
    if (end) {
      out.push(`  Tagesende bei richtiger Lösung: ${endText(end)}`);
      (end.options ?? []).forEach((o, i) => out.push(`    mit Option ${i + 1} der Ereigniskarte: ${endText(o)}`));
    }
    if (d.evening) eveningReport(d, end, data.metagame?.beisl);
    d.storyEvents.forEach((e, i) => {
      if (e.condition) out.push(`  Bedingung: storyEvents.${i} (${e.type}${e.from ? ` ${e.from}` : ''}, ${moment(e.at)}) nur bei ${cond(e.condition)}`);
    });
    d.storyEvents.forEach((e, i) => {
      if (e.provisional) provisional.push(`Tag ${d.day}, storyEvents.${i} (${e.type}${e.id ? ` ${e.id}` : ''}, ${moment(e.at)}): ${short(e.text ?? e.headline ?? e.feature ?? '')}`);
    });
    for (const q of d.questions ?? []) {
      if (q.provisional) provisional.push(`Tag ${d.day}, Frage ${q.id}${q.from ? ` von ${q.from}` : ''}: ${short(q.text)} | Antwort: ${short(q.answer.text)}`);
    }
  }
  out.push('');
}

/** Evening of a day (SPEC 10.5, ab 0.9.0). */
function eveningReport(d, end, beisl) {
  const ev = d.evening;
  const at = (e) => (e?.arrival === undefined ? '–' : (e.arrival ?? 'zu spät'));
  out.push(`  Abend: ${ev.kind}${ev.beisl ? '' : ' (nur heim)'}${ev.missWarning ? ', mit Nachfrage bei „heim“' : ''}`);
  if (ev.provisional) provisional.push(`Tag ${d.day}, evening.card: ${short(ev.card)}`);
  if (ev.provisional) provisional.push(`Tag ${d.day}, evening.home: ${short(ev.home.text)}`);
  const b = ev.beisl;
  if (!b || !beisl) return;
  out.push(`    Ankunft bei richtiger Lösung: ${at(end)}${end?.rested ? `, ausgeschlafen ${at(end.rested)} (Tagesende ${core.formatClock(end.rested.end)})` : ''}`);
  const q = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const inRange = (s, a, z) => q(s) >= q(a) && q(s) <= q(z);
  for (const s of beisl.slots) {
    const seated = b.present.filter((p) => inRange(s, p.from, p.to)).map((p) => `${p.figure} (${p.seat})`);
    const hats = b.present.filter((p) => inRange(s, p.hatFrom ?? p.from, p.hatTo ?? p.to) && !inRange(s, p.from, p.to)).map((p) => `Hut ${p.figure}`);
    const tick = (b.ticker ?? []).find((t) => t.at === s);
    out.push(`    ${s}: ${[...seated, ...hats].join(', ') || '–'}${tick ? ` | Ticker: ${short(tick.text, 60)}` : ''}`);
  }
  out.push(`    Gespräche: ${b.talks.length ? b.talks.map((t) => `${t.id} (${t.figure}, ${t.from}–${t.to})`).join(', ') : '–'}${b.maxTalks ? `, höchstens ${b.maxTalks}` : ''}`);
  const hunches = new Set();
  const leaks = new Set();
  const talks = [['opening', b.opening], ...b.talks.map((t) => [t.id, t])];
  for (const [id, t] of talks) {
    for (const [nid, n] of Object.entries(t.nodes)) {
      if (n.hunch) hunches.add(`${n.hunch} (${id}/${nid})`);
      if (n.skip) out.push(`    ${id}/${nid} übersprungen bei ${cond(n.skip)}`);
      for (const a of n.answers ?? []) {
        if (a.hunch) hunches.add(`${a.hunch} (${id}/${nid})`);
        if (a.leak) leaks.add(`${a.leak} (${id}/${nid})`);
        if (a.loose?.leak) leaks.add(`${a.loose.leak} (${id}/${nid}, locker)`);
      }
      if (ev.provisional) {
        const text = typeof n.text === 'string' ? n.text : n.text.at(-1).text;
        provisional.push(`Tag ${d.day}, ${id === 'opening' ? 'Eröffnung' : `Gespräch ${id}`}, Knoten ${nid}: ${short(text)}`);
      }
    }
  }
  out.push(`    Ahnungen: ${[...hunches].join(', ') || '–'}`, `    Mosaik: ${[...leaks].join(', ') || '–'}`);
}

out.push(`# Vorläufige Texte (${provisional.length})`, '', ...(provisional.length ? provisional : ['keine']));
console.log(out.join('\n'));
