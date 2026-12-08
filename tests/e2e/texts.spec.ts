import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LONG, drawUntil, enter, fileAkte, filedOn, freshStart, key, longTest, markKey, nextDay, openAkte, playDay, pullOut, solutionFor, solveNext, startAtDay, startAtEvening, stampAkte, zoomNewspaper } from './helpers';

/**
 * Auftrag 02: Jeder Text, den der Spieler sieht oder ein Screenreader vorliest,
 * stammt aus content/ui.json oder aus der Inhaltsdatei. Ergänzt den Literal-Test
 * in tests/unit: der findet Text im Quellcode, dieser hier Text im fertigen DOM,
 * auch wenn er über eine Variable hineinkommt (z. B. ein Enum-Wert als Beschriftung).
 */

const dir = join(import.meta.dirname, '..', 'fixtures', 'content');
const ui = JSON.parse(readFileSync(join(dir, 'ui.json'), 'utf8')) as Record<string, Record<string, string> | string>;
const content = JSON.parse(readFileSync(join(dir, 'akt1.json'), 'utf8'));

/** Fields that hold ids or enum values; they are never shown as such. */
const NOT_SHOWN = new Set(['type', 'kind', 'correct', 'correctStamp', 'stamps', 'options', 'rules', 'cases', 'sourceUrl', 'version', 'value', 'feature', 'decision', 'answerType']);

const atoms = new Set<string>();
const collect = (v: unknown, field = '') => {
  if (typeof v === 'string' || typeof v === 'number') {
    if (!NOT_SHOWN.has(field)) atoms.add(String(v).trim());
  } else if (Array.isArray(v)) v.forEach((x) => collect(x, field));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => collect(x, k));
};
collect(content);
// Names of holidays in the desk calendar come from kalender.json (SPEC 3).
collect(JSON.parse(readFileSync(join(dir, 'kalender.json'), 'utf8')).holidays);
// Option objects ({ value, label }) are shown by label; plain string options by texts.optionLabels.
for (const k of content.cases) for (const d of [...(k.decisions ?? []), ...(k.followUp?.decisions ?? [])]) for (const o of d.options ?? []) if (typeof o !== 'string') atoms.add(o.label);

const patterns: { key: string; re: RegExp; holes: number }[] = [];
for (const [area, entries] of Object.entries(ui)) {
  if (typeof entries === 'string') continue;
  for (const [k, text] of Object.entries(entries)) {
    const parts = text.trim().split(/\{\w+\}/);
    if (parts.length === 1) atoms.add(text.trim());
    else {
      const esc = parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      patterns.push({ key: `${area}.${k}`, re: new RegExp(`^${esc.join('(.+?)')}$`), holes: parts.length - 1 });
    }
  }
}

/** What the player types into an amount field comes back as typed when unreadable. */
const TYPED = 'abc';
atoms.add(TYPED);

const AMOUNT = /^−?\d{1,3}(\.\d{3})*,\d{2} €$/;
const NUMBER = /^\d+(,5)?$/;
/** Calculator display: Austrian number format, possibly unfinished (`4.236,`). */
const CALC_NUMBER = /^−?\d{1,3}(\.\d{3})*(,\d*)?$/;
/** Clock times `H:MM` are formatting, not text (SPEC 7.9). */
const CLOCK = /^\d{1,2}:[0-5]\d$/;
/** Act numbers on the end screen. */
const ROMAN = /^[IVXLCDM]+$/;
/** Names of months and weekdays come from Intl.DateTimeFormat with de-AT (SPEC 3), as do whole dates in the calendar. */
const intl = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat('de-AT', { ...o, timeZone: 'UTC' }).format(d);
for (let m = 0; m < 12; m++) atoms.add(intl({ month: 'long' }, new Date(Date.UTC(2026, m, 1))));
for (let d = 1; d <= 7; d++) atoms.add(intl({ weekday: 'short' }, new Date(Date.UTC(2024, 0, d))));
const LONG_DATE = (s: string) => {
  const m = /^(\S+) (\d{1,2})\. (\S+) (\d{4})$/.exec(s);
  return !!m && atoms.has(m[1]!.replace(/\.?,$/, '')) && atoms.has(m[3]!);
};

/** True if `s` is an allowed atom or a ui.json pattern whose holes are allowed again. */
function allowed(s: string, depth = 3): boolean {
  s = s.trim();
  if (s === '' || atoms.has(s) || AMOUNT.test(s) || NUMBER.test(s) || CALC_NUMBER.test(s) || CLOCK.test(s) || ROMAN.test(s) || LONG_DATE(s)) return true;
  if (depth === 0) return false;
  // A list joined with commas (words of the beer mat) is formatting: each part must be allowed.
  if (s.includes(', ') && s.split(', ').every((part) => allowed(part, depth - 1))) return true;
  for (const p of patterns) {
    for (const re of [p.re, new RegExp(p.re.source.replaceAll('(.+?)', '(.+)'))]) {
      const m = re.exec(s);
      if (m && m.slice(1).every((g) => allowed(g, depth - 1))) return true;
    }
  }
  return false;
}

/** Content texts, for pieces of excerpts and highlighted passages (search in the codex). */
const contentTexts = [...atoms].filter((a) => a.length > 20);
/** A piece of an excerpt must be part of one content text. Other texts lose the marker and are checked as usual. */
function excerptOk(s: string): boolean {
  if (!s.startsWith('\u0000')) return false;
  const piece = s.slice(1).trim();
  return piece === '' || allowed(piece) || contentTexts.some((t) => t.includes(piece));
}

const seen = new Set<string>();
async function check(page: Page, where: string) {
  const items = await page.evaluate(() => {
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement?.closest('script, style')) continue;
      // Excerpts and highlighted passages split a content text into pieces; marked for the check.
      const excerpt = n.parentElement?.closest('[data-excerpt]') ? '\u0000' : '';
      if (n.textContent?.trim()) out.push(excerpt + n.textContent);
    }
    const attrs = ['aria-label', 'aria-roledescription', 'aria-valuetext', 'aria-description', 'placeholder', 'title', 'alt'];
    for (const el of document.body.querySelectorAll('*')) for (const a of attrs) if (el.hasAttribute(a)) out.push(el.getAttribute(a)!);
    out.push(document.title);
    return out;
  });
  items.forEach((s) => seen.add(s.trim()));
  const foreign = [...new Set(items.filter((s) => !allowed(s) && !excerptOk(s)).map((s) => s.trim()))];
  expect(foreign, `Text ohne Herkunft in ui.json oder Inhalt (${where})`).toEqual([]);
}

const flip = (v: string) => (v === 'anerkennen' ? 'streichen' : 'anerkennen');

test('jeder sichtbare und vorgelesene Text stammt aus ui.json oder dem Inhalt', LONG, async ({ page }) => {
  longTest(180_000);
  await freshStart(page);
  await check(page, 'Startbildschirm');
  await page.locator('.settings summary').click();
  await check(page, 'Einstellungen');
  await page.locator('.settings summary').click();

  await key(page, 'new-game').click();
  // Prologue (Auftrag 07): every screen.
  for (let i = 0; i < content.prologue.length; i++) {
    await check(page, `Vorspann ${i + 1}`);
    await key(page, 'prologue-next').click();
  }
  await check(page, 'Tag 1 Beginn');
  await key(page, 'begin').click();
  await check(page, 'leerer Tisch');
  await key(page, 'stack').click();
  await check(page, 'Akte offen');
  await key(page, 'stack').click();
  await expect(page.locator('.desk-message')).toHaveText('Es liegt schon eine Akte am Tisch. Erst ablegen.');
  await check(page, 'Meldung: nur eine Akte');
  await pullOut(page, 0);
  await key(page, 'paper-0').dblclick();
  await check(page, 'Zoom');
  await page.keyboard.press('Escape');
  await check(page, 'Kodex zu');
  await key(page, 'codex-book').click();
  await check(page, 'Kodex am Tisch');
  await key(page, 'codex-read').click();
  await check(page, 'Kodex offen');
  await key(page, 'codex-search').fill('werbungskosten');
  await check(page, 'Kodex-Suche');
  await key(page, 'hit-R1').click();
  await check(page, 'Kodex-Treffer markiert');
  await key(page, 'codex-search-clear').click();
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowRight');
  await check(page, 'Kodex gesperrte Seite');
  await page.keyboard.press('Escape');
  await key(page, 'codex-putback').click();

  // Day 1 wrong: flipped verdicts, one left open, wrong stamp → reprimand and every error line.
  for (let first = true; await page.locator('.screen.desk').isVisible(); first = false) {
    if (!first) await key(page, 'stack').click();
    const id = (await page.locator('.pruefvermerk').getAttribute('data-akte'))!;
    const s = solutionFor(id);
    // Verdicts flipped; the first position of the first Akte stays undecided („–“ in the summary).
    const answers = Object.entries(s.positions).slice(first ? 1 : 0);
    for (const [pid, v] of answers) await key(page, `pos-${pid}-${flip(v)}`).click();
    await stampAkte(page, s.stamp);
    await check(page, `gestempelt ${id}`);
    await fileAkte(page);
  }
  await check(page, 'Auswertung Tag 1 mit Ermahnung');

  // Day 2 correct, day 3 with a wrong option and 3-4 sent back for documents; every evening at home.
  await nextDay(page);
  await check(page, 'Tag 2 Beginn');
  await key(page, 'begin').click();
  while (await page.locator('.screen.desk').isVisible()) await solveNext(page);
  await check(page, 'Auswertung Tag 2');
  await nextDay(page);
  await check(page, 'Tag 3 Beginn');
  await key(page, 'begin').click();
  while (await page.locator('.screen.desk').isVisible()) {
    await key(page, 'stack').click();
    const id = (await page.locator('.pruefvermerk').getAttribute('data-akte'))!;
    const s = solutionFor(id);
    for (const [pid, v] of Object.entries(s.positions)) await key(page, `pos-${pid}-${v}`).click();
    if (s.option) {
      const other = await page.locator(`.option:not([data-key="opt-${s.option}"])`).first().getAttribute('data-key');
      await key(page, other!).click();
    }
    await check(page, `Tag 3 ${id}`);
    await stampAkte(page, s.stamp);
    await fileAkte(page);
  }
  await check(page, 'Auswertung Tag 3');
  await nextDay(page);
  await check(page, 'Tag 4 Beginn mit Zeitung');
  await key(page, 'begin').click();
  await key(page, 'stack').click();
  await check(page, 'Nachreichung');
  const s = solutionFor((await page.locator('.pruefvermerk').getAttribute('data-akte'))!);
  await stampAkte(page, s.stamp);
  await fileAkte(page);
  // Day 4: Entscheidungen with options as text and as objects, wrong answers everywhere.
  for (;;) {
    await key(page, 'stack').click();
    const id = (await page.locator('.pruefvermerk').getAttribute('data-akte'))!;
    await check(page, `Tag 4 ${id}`);
    const sol = solutionFor(id);
    for (const d of Object.keys(sol.decisions)) {
      const other = await page.locator(`[data-decision="${d}"] .option[aria-pressed="false"]`).last().getAttribute('data-key');
      await key(page, other!).click();
    }
    await stampAkte(page, sol.stamp === 'bescheid' ? 'ergaenzung' : 'bescheid');
    await fileAkte(page);
    if (!(await page.locator('.screen.desk').isVisible())) break;
  }
  await check(page, 'Auswertung Tag 4 mit Entscheidungsfehlern');

  // Day 5: newspaper on the desk, zoomed; 5-3 with a wrong pair marked and the right one forgotten.
  await startAtDay(page, 5);
  await check(page, 'Tag 5 Beginn');
  await drawUntil(page, '5-3');
  await zoomNewspaper(page);
  await check(page, 'Zeitung gezoomt');
  await page.keyboard.press('Escape');
  await pullOut(page, 0);
  await pullOut(page, 1);
  await key(page, 'stamp-ergaenzung').click();
  await check(page, 'Gegenüberstellung');
  await key(page, 'mark-0-0').press('Enter');
  await key(page, 'mark-1-0').press('Enter');
  await check(page, 'Markierung gesetzt');
  await enter(page, '5-3', { ...solutionFor('5-3'), marks: [] });
  while (await page.locator('.screen.desk').isVisible()) await solveNext(page);
  await check(page, 'Auswertung Widersprüche');

  // Day 6: question choice, a wrong one.
  await startAtDay(page, 6);
  await drawUntil(page, '6-3');
  await key(page, 'stamp-ergaenzung').click();
  await check(page, 'Nachfrage-Auswahl');
  await key(page, 'inq-q3').click();
  await key(page, 'stamp-field').click();
  await fileAkte(page);
  while (await page.locator('.screen.desk').isVisible()) await solveNext(page);
  await check(page, 'Auswertung Nachfrage');

  // Day 7: pinboard with a question, a clue, a wrong try and the answer (Auftrag 06; carbon copies and needles only with a pin question).
  await startAtDay(page, 7, { filed: true, queue: ['7-3', '7-1'] });
  await check(page, 'Tag 7 neue Frage');
  await key(page, 'begin').click();
  await key(page, 'drawer').click();
  await check(page, 'Lade klemmt');
  await key(page, 'stack').click();
  await enter(page, '7-3', solutionFor('7-3'));
  await check(page, 'Meldung neuer Hinweis');
  await key(page, 'pinboard').click();
  await check(page, 'Pinnwand mit Hinweis');
  await page.locator('.clue-card.in-hand').first().click();
  await check(page, 'Hinweis gewählt');
  await key(page, 'q-q1').click();
  await check(page, 'Frage beantwortet');
  await key(page, 'pb-close').click();

  // Day 9: the drawer (akt1 0.8.0: open from the morning of day 9).
  await startAtDay(page, 9, { queue: ['9-1'] });
  await key(page, 'begin').click();
  await key(page, 'drawer').click();
  await check(page, 'Lade offen');
  await page.keyboard.press('Escape');

  // Day 8 and 9: calculator, amounts (wrong and unreadable), phone call.
  await startAtDay(page, 8);
  await check(page, 'Tag 8 Freischaltung Rechner');
  await drawUntil(page, '8-1');
  await key(page, 'calendar-tool').click();
  await key(page, 'cal-prev').click();
  await key(page, 'cal-2026-3-21').click();
  await check(page, 'Kalender Beginn');
  await key(page, 'cal-next').click();
  await key(page, 'cal-2026-4-3').click();
  await check(page, 'Kalender Abstand');
  await key(page, 'cal-putback').click();
  await key(page, 'calc-tool').click();
  for (const k of ['1', 'comma', '5', 'div', '0', 'eq']) await key(page, `calc-${k}`).click();
  await check(page, 'Rechner Fehler');
  await key(page, 'calc-clear').click();
  for (const k of ['4', '2', '3', '6', 'comma', '7']) await key(page, `calc-${k}`).click();
  await check(page, 'Rechner Zahl');
  await key(page, 'amt-d1').fill(TYPED);
  await key(page, 'amt-d2').fill('181');
  await key(page, 'amt-d2').blur();
  await check(page, 'Betragsfeld');
  await enter(page, '8-1', { ...solutionFor('8-1'), amounts: {} });
  while (await page.locator('.screen.desk').isVisible()) await solveNext(page);
  await check(page, 'Auswertung Beträge');
  await startAtDay(page, 9);
  await check(page, 'Tag 9 Anruf');
  // An event card at the end of the day (akt1 0.8.0: Wallner's Zusatzakte).
  await startAtDay(page, 9, { queue: ['9-6'], results: filedOn(['9-1', '9-2', '9-3', '9-4', '9-5'], 9) });
  await key(page, 'begin').click();
  await openAkte(page);
  await enter(page, '9-6', solutionFor('9-6'), 'click', { keepEvents: true });
  await expect(page.locator('[data-event-card]')).toBeVisible();
  await check(page, 'Ereigniskarte am Tagesende');

  // Day 10: note with title, then the end screen of Akt I.
  await startAtDay(page, 10);
  await check(page, 'Tag 10 Beginn');
  await playDay(page);
  await check(page, 'Auswertung Tag 10');
  await page.locator('.result details > summary').first().click();
  await page.locator('.rule-jump').first().click();
  await check(page, 'Sprung in den Kodex');
  await page.keyboard.press('Escape');
  await nextDay(page);
  await check(page, 'Ende von Akt I');

  // Coverage: the walk reached the labels that used to be raw enum values.
  for (const t of ['anerkennen', 'streichen', 'voll', 'reduziert', 'aus']) expect([...seen]).toContain(t);
});

test('Abend: Abendkarte, Heimabend, Gaststube, Dialog, Angebot, Bierdeckel und Morgen ohne Text im Code', async ({ page }) => {
  // Day 4 at home.
  await startAtEvening(page, 4, { effects: 'aus' });
  await check(page, 'Abendkarte Tag 4');
  await key(page, 'evening-home').click();
  await check(page, 'Heimabend');
  // Day 5: card with missWarning, then a talk with stage directions.
  await startAtEvening(page, 5, { evenings: { 4: { choice: 'home' } }, effects: 'aus' });
  await key(page, 'evening-home').click();
  await check(page, 'Abendkarte mit missWarning');
  await startAtEvening(page, 5, { phase: 'beisl', evenings: { 4: { choice: 'home' }, 5: { choice: 'beisl', steps: [{ opening: [0] }, { talk: 't5-schweiger', answers: [2, 0] }] } }, effects: 'aus' });
  await check(page, 'Dialog mit Regieanweisung');
  await page.keyboard.press('1');
  await check(page, 'letzte Antwort');
  // 20:00: four Achterl gone, Pepi's hunch in the hand; the offer of the fifth.
  const steps = [{ opening: [0] }, { talk: 't5-schweiger', answers: [2, 0, 0] }, { talk: 't5-pepi-ruhig', answers: [0, 0] }, { newspaper: true }, { talk: 't5-pepi-stammtisch', answers: [2, 0] }, { talk: 't5-kehrwisch', answers: [0, 0] }];
  await startAtEvening(page, 5, { phase: 'beisl', evenings: { 4: { choice: 'home' }, 5: { choice: 'beisl', steps } }, effects: 'aus' });
  await check(page, 'Gaststube 20:00 mit Ahnung');
  await key(page, 'figure-schmaehtandler').click();
  await check(page, 'Angebot fünftes Achterl');
  await page.keyboard.press('1');
  await check(page, 'Gespräch nach dem fünften');
  await page.keyboard.press('Escape');
  await check(page, 'Bierdeckel');
  await key(page, 'next-morning').click();
  await key(page, 'begin').click();
  await key(page, 'home-card').press('Enter');
  await check(page, 'Bierdeckel am Morgen');
});
