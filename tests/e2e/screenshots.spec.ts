import { expect, test, type Page } from '@playwright/test';
import { closeDeskEvents, dragTo, raw, drawUntil, enter, filedOn, freshStart, key, markKey, nextDay, oneHourOn, openAkte, playDay, pullOut, solutionFor, startAtDay, startAtEvening, stampAkte, zoomNewspaper, newGame, type EveningStep } from './helpers';

/** Screenshots of the main views (SPEC section 10.3), only with `npm run screenshots`. Output: screenshots/. */
const shot = (name: string) => `screenshots/${name}.png`;
const calm = (p: Page) => p.evaluate(() => document.fonts.ready).then(() => p.waitForTimeout(700));

test('Screenshots Akt I (SPEC 10.3)', async ({ page }) => {
  test.setTimeout(180_000);
  await freshStart(page);
  await page.screenshot({ path: shot('01-startbildschirm'), fullPage: true });

  // Morning paper: intro and on the desk.
  await startAtDay(page, 4);
  await page.screenshot({ path: shot('02-tag4-morgenzeitung-intro'), fullPage: true });
  await key(page, 'begin').click();
  await zoomNewspaper(page);
  await page.waitForTimeout(250);
  await page.screenshot({ path: shot('03-morgenzeitung-zoom') });
  await page.keyboard.press('Escape');

  // Gegenüberstellung with one pair (5-3, six papers, all taken out).
  await startAtDay(page, 5);
  await drawUntil(page, '5-3');
  for (let i = 0; i < 6; i++) await pullOut(page, i);
  const w = solutionFor('5-3').marks[0]!;
  await key(page, 'stamp-ergaenzung').click();
  await key(page, markKey('5-3', w.b)).press('Enter');
  await key(page, markKey('5-3', w.a)).press('Enter');
  await key(page, 'mark-0-1').press('Enter'); // a pending first line of the next pair
  await calm(page);
  await page.screenshot({ path: shot('04-gegenueberstellung-paar') });
  await page.keyboard.press('Escape');

  // Question choice before the stamp (6-3).
  await startAtDay(page, 6);
  await drawUntil(page, '6-3');
  const s63 = solutionFor('6-3');
  for (const [d, v] of Object.entries(s63.decisions)) await key(page, `dec-${d}-${v}`).click();
  await key(page, 'stamp-ergaenzung').click();
  await calm(page);
  await page.screenshot({ path: shot('05-nachfrage-auswahl') });

  // Codex open with a hint rule (R28, day 6).
  await page.keyboard.press('k');
  await page.keyboard.press('Home');
  await key(page, 'toc-R28').click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: shot('06-kodex-hinweisregel') });
  await page.keyboard.press('Escape');

  // Desk with an amount field and the calculator (day 8, 8-1).
  await startAtDay(page, 8);
  await page.screenshot({ path: shot('07-tag8-freischaltung-rechner'), fullPage: true });
  await drawUntil(page, '8-1');
  await key(page, 'calc-tool').click();
  await key(page, 'amt-d1').fill('300');
  await key(page, 'dec-d3-nein').click();
  for (const k of ['1', '5', '0', '0', 'div', '5', 'eq']) await key(page, `calc-${k}`).click();
  await calm(page);
  await page.screenshot({ path: shot('08-entscheidungen-betragsfeld-rechner') });
  await page.locator('.calculator').screenshot({ path: shot('09-rechner') });

  // Day 9: phone call; evaluation with a wrong amount and a missed contradiction.
  await startAtDay(page, 9);
  await page.screenshot({ path: shot('10-tag9-anruf'), fullPage: true });
  await playDay(page, {
    answer: (id) => {
      const s = solutionFor(id);
      if (id === '9-2') return { ...s, marks: [] };
      if (id === '9-5') return { ...s, amounts: { ...s.amounts, d3: '4236,07' } };
      return s;
    },
  });
  await page.locator('.result[data-akte="9-5"] details').evaluate((d) => ((d as HTMLDetailsElement).open = true));
  await page.screenshot({ path: shot('11-auswertung-betrag-widerspruch'), fullPage: true });

  // End of Akt I after day 10.
  await startAtDay(page, 10);
  await page.screenshot({ path: shot('12-tag10-intro'), fullPage: true });
  await playDay(page);
  await nextDay(page);
  await page.screenshot({ path: shot('13-ende-akt-1'), fullPage: true });
});

/** The desk of Auftrag 05 (SPEC 7.1 to 7.5, 10.3), at 1280 × 720. Output: screenshots/tisch-*.png. */
test('Screenshots Arbeitstisch', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await freshStart(page);
  await newGame(page);
  await key(page, 'begin').click();
  await calm(page);
  await page.screenshot({ path: shot('tisch-01-leer-tag1') });
  await openAkte(page);
  await calm(page);
  await page.screenshot({ path: shot('tisch-02-mappe-tasche') });
  for (const i of [0, 1, 2]) await pullOut(page, i);
  await key(page, 'codex-book').click();
  await calm(page);
  await page.screenshot({ path: shot('tisch-03-drei-papiere-kodex') });
  await key(page, 'pos-p1-anerkennen').click();
  await key(page, 'pos-p2-streichen').click();
  // A stamp taken from the holder, hovering over the stamp field.
  await key(page, 'stamp-bescheid').click();
  const field = (await page.locator('.stamp-field').boundingBox())!;
  await page.mouse.move(field.x + field.width / 2 + 10, field.y + field.height / 2 + 6, { steps: 4 });
  await calm(page);
  await page.screenshot({ path: shot('tisch-04-stempel-aufgenommen') });
  await key(page, 'stamp-field').click();
  await key(page, 'close-akte').click();
  await expect(page.locator('.folder.on-desk')).toBeVisible();
  await calm(page);
  await page.screenshot({ path: shot('tisch-05-zugeklappt-gestempelt') });
  await key(page, 'folder-outbox').click();

  // Day 8: calendar and calculator open next to an Akte.
  await startAtDay(page, 8);
  await key(page, 'begin').click();
  await key(page, 'calendar-tool').click();
  await key(page, 'calc-tool').click();
  await openAkte(page);
  await calm(page);
  await page.screenshot({ path: shot('tisch-06-tag8-kalender-rechner') });
  // Calendar April 2026 with a chosen range (from 21 March).
  await key(page, 'cal-prev').click();
  await key(page, 'cal-2026-3-21').click();
  await key(page, 'cal-next').click();
  await key(page, 'cal-2026-4-3').click();
  await page.locator('.calendar-open').screenshot({ path: shot('tisch-07-kalender-april-auswahl') });

  // Longest Prüfvermerk of Akt I (7-4, five decisions) and 7-3 with six papers out.
  await startAtDay(page, 7);
  await drawUntil(page, '7-3');
  for (let i = 0; i < 6; i++) await pullOut(page, i);
  await calm(page);
  await page.screenshot({ path: shot('tisch-08-sechs-papiere') });
  await enter(page, '7-3', solutionFor('7-3'));
  await openAkte(page);
  await calm(page);
  await page.screenshot({ path: shot('tisch-09-laengster-pruefvermerk-7-4') });

  for (const [w, h] of [[1920, 1080], [1024, 768]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await calm(page);
    await page.screenshot({ path: shot(`tisch-10-${w}x${h}`) });
  }
});

test('Screenshots Effekte und Einstellungen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await freshStart(page);
  await newGame(page);
  await key(page, 'begin').click();
  await openAkte(page);
  await key(page, 'pos-p1-anerkennen').click();
  await key(page, 'pos-p2-streichen').click();
  await stampAkte(page, 'bescheid');
  await page.waitForTimeout(600);
  await page.screenshot({ path: shot('16-gestempelt') });
  await page.locator('.settings summary').click();
  await page.screenshot({ path: shot('17-einstellungen') });
});

/** Codex views of Auftrag 04 (SPEC 6, 10.3). Output: screenshots/kodex-*.png. */
test('Screenshots Kodex als Buch', async ({ page }) => {
  test.setTimeout(120_000);
  const settle = (p: Page) => p.evaluate(() => document.fonts.ready).then(() => p.waitForTimeout(650));
  await page.setViewportSize({ width: 1440, height: 900 });

  // 1. Closed in the tool rail, day 1 and day 10 (thickness).
  await freshStart(page);
  await newGame(page);
  await key(page, 'begin').click();
  await page.screenshot({ path: shot('kodex-01-zu-tag1') });
  await page.locator('.tool-codex').screenshot({ path: shot('kodex-01a-zu-tag1-detail') });
  // 6. Locked page on day 1.
  await page.keyboard.press('k');
  await settle(page);
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowRight');
  await settle(page);
  await page.screenshot({ path: shot('kodex-06-gesperrte-seite') });
  await page.keyboard.press('Escape');

  await startAtDay(page, 10);
  await key(page, 'begin').click();
  await page.screenshot({ path: shot('kodex-01-zu-tag10') });
  await page.locator('.tool-codex').screenshot({ path: shot('kodex-01b-zu-tag10-detail') });
  // On the desk, small double page.
  await key(page, 'codex-book').click();
  await settle(page);
  await page.locator('.desk-book').screenshot({ path: shot('kodex-11-am-tisch') });

  // 4. Today's delivery with „neu“ (opens there).
  await page.keyboard.press('k');
  await settle(page);
  await page.screenshot({ path: shot('kodex-04-heutige-lieferung-neu') });
  // 2. Register on day 10.
  await page.keyboard.press('Home');
  await settle(page);
  await page.screenshot({ path: shot('kodex-02-inhaltsverzeichnis-tag10') });
  // 3. Hint rule.
  await key(page, 'toc-R36').click();
  await settle(page);
  await page.screenshot({ path: shot('kodex-03-hinweisregel') });
  // 5. Search with hits, then the marked word in the text.
  await key(page, 'codex-search').fill('abzugsfahig');
  await settle(page);
  await page.screenshot({ path: shot('kodex-05a-suche-treffer') });
  await page.locator('.search-hit').nth(1).click();
  await settle(page);
  await page.screenshot({ path: shot('kodex-05b-suche-markiert') });
  await key(page, 'codex-search-clear').click();
  // 7. Register tabs with locked tabs (day 4).
  await page.keyboard.press('Escape');
  await startAtDay(page, 4);
  await key(page, 'begin').click();
  await page.keyboard.press('k');
  await settle(page);
  await page.locator('.register-tabs').screenshot({ path: shot('kodex-07-griffregister') });
  await page.screenshot({ path: shot('kodex-07b-tag4-geoeffnet') });
  // 9. Mid page turn (effects „voll“).
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(190);
  await page.screenshot({ path: shot('kodex-09-umblaettern') });
  await page.keyboard.press('Escape');

  // 8. Narrow view with a single page.
  await page.setViewportSize({ width: 390, height: 844 });
  await startAtDay(page, 10);
  await key(page, 'begin').click();
  await page.screenshot({ path: shot('kodex-08a-mobil-tisch'), fullPage: true });
  await page.keyboard.press('k');
  await settle(page);
  await page.screenshot({ path: shot('kodex-08-mobil-einzelseite') });
  await page.keyboard.press('Home');
  await settle(page);
  await page.screenshot({ path: shot('kodex-08b-mobil-inhalt') });

  // 1280 × 720 for the smallest double page.
  await page.setViewportSize({ width: 1280, height: 720 });
  await startAtDay(page, 9);
  await key(page, 'begin').click();
  await page.keyboard.press('k');
  await settle(page);
  await page.screenshot({ path: shot('kodex-10-1280x720') });
});

test('Screenshots Pinnwand und Lade (Auftrag 06)', async ({ page }) => {
  test.setTimeout(120_000);
  const ES118 = '7-3|Rechnung Eventservice GmbH|Rechnungsnummer';
  const WOLF = '2-4|Arbeitnehmerveranlagung 2025|Arbeitgeber';

  // Day 7: the new question as a note, then the desk with the cork board.
  await startAtDay(page, 7, { filed: true, queue: ['7-3', '7-1'] });
  await calm(page);
  await page.screenshot({ path: shot('40-tag7-intro-neue-frage'), fullPage: true });
  await key(page, 'begin').click();
  await calm(page);
  await page.screenshot({ path: shot('41-tag7-tisch-pinnwand') });

  // File 7-3: the clue comes into the hand.
  const id = await openAkte(page);
  await enter(page, id, solutionFor(id));
  await key(page, 'pinboard').click();
  await calm(page);
  await page.screenshot({ path: shot('42-pinnwand-vor-zuordnen') });
  const card = key(page, `card-${ES118}`);
  const q1 = (await key(page, 'q-q1').boundingBox())!;
  const b = (await card.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(q1.x + q1.width / 2, q1.y + q1.height / 2, { steps: 8 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: shot('43-pinnwand-ziehen-ueber-q1') });
  await page.mouse.up();
  await calm(page);
  await page.screenshot({ path: shot('44-pinnwand-q1-geloest-q2') });
  await page.keyboard.press('Escape');

  // Day 10: all three answered, the drawer (no carbon copies in Akt I, SPEC 7.6).
  // Evening events shown already, so the drawer is open (Auftrag 07).
  await startAtDay(page, 10, { filed: true, queue: ['10-4', '10-1'], eventsShown: { 10: [3, 4, 5] }, board: { placed: { q1: [ES118], q2: [WOLF] }, pinned: [], seenClues: [], seenAnswers: ['q1', 'q2'], misses: 0 } });
  await key(page, 'begin').click();
  await calm(page);
  await page.screenshot({ path: shot('45-tag10-tisch-lade') });
  const id10 = await openAkte(page);
  await enter(page, id10, solutionFor(id10));
  await key(page, 'pinboard').click();
  await key(page, 'card-10-4|@representative').click();
  await key(page, 'q-q3').click();
  await calm(page);
  await page.screenshot({ path: shot('46-pinnwand-alle-beantwortet') });
  await page.keyboard.press('Escape');
  await key(page, 'drawer').click();
  await calm(page);
  await page.screenshot({ path: shot('48-lade-tag10') });
  await page.keyboard.press('Escape');

  // Summary: jump into the codex.
  await startAtDay(page, 1, { queue: ['1-1'] });
  await key(page, 'begin').click();
  const id1 = await openAkte(page);
  await enter(page, id1, solutionFor(id1));
  await page.locator('.result details > summary').first().click();
  await page.locator('.rule-jump').first().click();
  await calm(page);
  await page.screenshot({ path: shot('50-auswertung-sprung-kodex') });
});

test('Screenshots Vorspann und Tagesablauf (Auftrag 07)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await freshStart(page);
  await key(page, 'new-game').click();
  for (let i = 1; i <= 3; i++) {
    await calm(page);
    await page.screenshot({ path: shot(`60-vorspann-${i}`) });
    await key(page, 'prologue-next').click();
  }

  // Clipping on day 5: on the card, on the desk and enlarged.
  await startAtDay(page, 5, { queue: ['5-1'] });
  await calm(page);
  await page.screenshot({ path: shot('61-tag5-ausschnitt-karte'), fullPage: true });
  await key(page, 'begin').click();
  await calm(page);
  await page.screenshot({ path: shot('62-tag5-ausschnitt-tisch') });
  await zoomNewspaper(page);
  await calm(page);
  await page.screenshot({ path: shot('63-tag5-ausschnitt-zoom') });
  await page.keyboard.press('Escape');

  // Day 10 (akt1 0.8.0): Pernold's call after 10-5, at the end Wallner's verdict and the poster.
  await startAtDay(page, 10, { queue: ['10-5', '10-6'] });
  await key(page, 'begin').click();
  let id = await openAkte(page);
  await enter(page, id, solutionFor(id), 'click', { keepEvents: true });
  await calm(page);
  await page.screenshot({ path: shot('64-tag10-pernold-anruf') });
  await key(page, 'event-continue').click();
  id = await openAkte(page);
  await enter(page, id, solutionFor(id), 'click', { keepEvents: true });
  for (let n = 0; await page.locator('.desk-event').isVisible(); n++) {
    const i = Number(await page.locator('.desk-event').getAttribute('data-event'));
    const type = raw.days[9].storyEvents[i].type as string;
    await calm(page);
    await page.screenshot({ path: shot(type === 'note' ? '66-tag10-plakat' : `65-tag10-urteil-${n}`) });
    await key(page, 'event-continue').click();
    await expect(page.locator(`.desk-event[data-event="${i}"]`)).toHaveCount(0);
  }
  // The drawer open from day 9 on.
  await startAtDay(page, 9, { queue: ['9-1'] });
  await key(page, 'begin').click();
  await key(page, 'drawer').click();
  await calm(page);
  await page.screenshot({ path: shot('67-tag9-lade-offen') });
});

test('Screenshots Uhr, Zuhause und Dienstschluss (Auftrag 08)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 720 });

  let id: string;
  // Day 1: desk with the wall clock; day 2 after the Beisl with the beer mat as home card, enlarged.
  await freshStart(page);
  await newGame(page);
  await key(page, 'begin').click();
  await calm(page);
  await page.screenshot({ path: shot('70-tag1-uhr') });
  await startAtDay(page, 2, { evenings: { 1: { choice: 'beisl', steps: [{ opening: [0] }, { left: true }] } } });
  await key(page, 'begin').click();
  await key(page, 'home-card').click();
  await calm(page);
  await page.screenshot({ path: shot('71-zuhause-bierdeckel-gross') });
  await page.keyboard.press('Escape');

  // Day 9: the event card at the end of the day (Zusatzakte) before and after the choice.
  await startAtDay(page, 9, { queue: ['9-6'], results: filedOn(['9-1', '9-2', '9-3', '9-4', '9-5'], 9) });
  await key(page, 'begin').click();
  await enter(page, await openAkte(page), solutionFor('9-6'), 'click', { keepEvents: true });
  await calm(page);
  await page.screenshot({ path: shot('72-tag9-ereigniskarte-tagesende') });
  await key(page, 'event-option-0').click();
  await calm(page);
  await page.screenshot({ path: shot('73-tag9-ereigniskarte-gewaehlt') });

  // Closing time on day 9 (9-1 to 9-4 done and one hour more).
  const day9 = { queue: ['9-5', '9-6'], results: [...filedOn(['9-1', '9-2', '9-3', '9-4'], 9), ...oneHourOn(9)], pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }] };
  await startAtDay(page, 9, day9);
  await key(page, 'begin').click();
  id = await openAkte(page);
  await enter(page, id, solutionFor(id));
  await calm(page);
  await page.screenshot({ path: shot('74-tag9-dienstschluss') });

  // „Bleiben“: the clock after 16:00 with its red rim; the summary and the morning of day 10.
  await key(page, 'closing-overtime').click();
  await calm(page);
  await page.screenshot({ path: shot('75-uhr-nach-16-roter-rand') });
  await page.getByTestId('wall-clock').screenshot({ path: shot('75a-uhr-nah') });
  id = await openAkte(page);
  await enter(page, id, solutionFor(id), 'click', { keepEvents: true });
  await closeDeskEvents(page, 'click', 1);
  await calm(page);
  await page.screenshot({ path: shot('76-auswertung-feierabend'), fullPage: true });
  await nextDay(page);
  await calm(page);
  await page.screenshot({ path: shot('77-tag10-morgen-nach-bleiben'), fullPage: true });

  // „Gehen“: day 10 starts with the backlog.
  await startAtDay(page, 9, day9);
  await key(page, 'begin').click();
  id = await openAkte(page);
  await enter(page, id, solutionFor(id));
  await key(page, 'closing-home').click();
  await closeDeskEvents(page, 'click', 1);
  await nextDay(page);
  await calm(page);
  await page.screenshot({ path: shot('79-tag10-rueckstand'), fullPage: true });

  // End of Akt I with backlog (a save on the end screen).
  const save = JSON.parse(await page.evaluate(() => localStorage.getItem('taxes-please/save/v1')!));
  const end = { ...save, day: 10, phase: 'actEnd', act: 1, queue: [], current: null, backlog: [{ akteId: '10-6', day: 10 }, { akteId: '10-7', day: 10 }] };
  await page.evaluate((s) => localStorage.setItem('taxes-please/save/v1', JSON.stringify(s)), end);
  await page.reload();
  await key(page, 'continue').click();
  await calm(page);
  await page.screenshot({ path: shot('80-ende-akt1-rueckstand'), fullPage: true });
});

/** Wiener Noir (SPEC 7.10, 10.3, 11): the light after the wall clock and the story screens. Output: screenshots/noir-*.png. */
test('Screenshots Wiener Noir', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const filed = (ids: string[], day: number, stamp?: string) => ids.map((akteId) => ({ akteId, day, answer: { positions: {}, stamp: stamp ?? solutionFor(akteId).stamp }, errors: [] }));
  const late = { closingAsked: { day: 9, answer: 'overtime' } };

  // Start screen and prologue in the lamp light.
  await freshStart(page);
  await calm(page);
  await page.screenshot({ path: shot('noir-01-startbildschirm') });
  await key(page, 'new-game').click();
  await calm(page);
  await page.screenshot({ path: shot('noir-02-vorspann') });

  // Light level 0: day 1 at 7:30.
  await startAtDay(page, 1, { effects: 'aus' });
  await key(page, 'begin').click();
  await calm(page);
  await page.screenshot({ path: shot('noir-03-tisch-stufe0-tag1-0730') });

  // Light level about 1: day 7 shortly before 14:30, the last Akte open.
  const day7 = raw.days.find((d: { day: number }) => d.day === 7).cases as string[];
  await startAtDay(page, 7, { effects: 'aus', queue: day7.slice(-1), results: filed(day7.slice(0, -1), 7) });
  await key(page, 'begin').click();
  await openAkte(page);
  await calm(page);
  await page.screenshot({ path: shot('noir-04-tisch-stufe1-tag7') });

  // Day 9 after „Bleiben“ at 16:45 (9-1 to 9-5 filed, 9-1 to 9-4 with an Ergänzungsersuchen; the one at 9-2 is needed and costs no time from 0.9.0), rain with effects „voll“.
  const day9 = ['9-1', '9-2', '9-3', '9-4', '9-5'];
  const results9 = day9.map((id, i) => ({ ...filed([id], 9)[0]!, answer: { positions: {}, stamp: i < 4 ? 'ergaenzung' : solutionFor(id).stamp } }));
  await startAtDay(page, 9, { queue: ['9-6'], results: [...results9, ...oneHourOn(9)], meta: late });
  await key(page, 'begin').click();
  await expect(page.getByTestId('wall-clock')).toHaveAttribute('data-time', '16:45');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: shot('noir-05-tag9-bleiben-1700') });

  // The same open Akte (9-6) at level 0 and level 2.
  await startAtDay(page, 9, { queue: ['9-6'], effects: 'aus' });
  await key(page, 'begin').click();
  await openAkte(page);
  await pullOut(page, 0);
  await calm(page);
  await page.screenshot({ path: shot('noir-06-akte-9-6-stufe0') });
  await startAtDay(page, 9, { queue: ['9-6'], results: [...filed([...day9, '8-1'], 9, 'ergaenzung'), ...oneHourOn(9)], effects: 'aus', meta: late });
  await key(page, 'begin').click();
  // Past 17:30, where the April curve reaches the night.
  await expect(page.locator('html')).toHaveAttribute('data-light', '2');
  await openAkte(page);
  await pullOut(page, 0);
  await calm(page);
  await page.screenshot({ path: shot('noir-07-akte-9-6-stufe2') });

  // Event card at the end of the day, closing time over the desk.
  await startAtDay(page, 9, { queue: ['9-6'], results: filed(['9-1', '9-2', '9-3', '9-4', '9-5'], 9), effects: 'aus' });
  await key(page, 'begin').click();
  await enter(page, await openAkte(page), solutionFor('9-6'), 'click', { keepEvents: true });
  await calm(page);
  await page.screenshot({ path: shot('noir-08-ereigniskarte') });
  await startAtDay(page, 9, { queue: ['9-5', '9-6'], results: [...filed(['9-1', '9-2', '9-3', '9-4'], 9), ...oneHourOn(9)], pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }], effects: 'aus' });
  await key(page, 'begin').click();
  await enter(page, await openAkte(page), solutionFor('9-5'));
  await expect(page.getByRole('dialog', { name: 'Dienstschluss' })).toBeVisible();
  await calm(page);
  await page.screenshot({ path: shot('noir-09-dienstschluss') });
  await key(page, 'closing-home').click();
  await closeDeskEvents(page, 'click', 1);
  await calm(page);
  await page.screenshot({ path: shot('noir-10-tagesauswertung'), fullPage: true });
});

/** Abend im Beisl (SPEC 7.11, Auftrag 10). Output: screenshots/beisl-*.png. */
test('Screenshots Abend im Beisl', async ({ page }) => {
  test.setTimeout(120_000);
  const home4 = { 4: { choice: 'home' as const } };
  const beisl5 = (steps: EveningStep[], effects: 'aus' | 'voll' = 'aus') =>
    startAtEvening(page, 5, { phase: 'beisl', evenings: { ...home4, 5: { choice: 'beisl', steps } }, effects });
  const room = async (name: string) => {
    await calm(page);
    await page.screenshot({ path: shot(name) });
  };

  // Evening card on day 5, with and without missWarning; evening at home on day 4.
  await startAtEvening(page, 5, { evenings: home4, effects: 'aus' });
  await room('beisl-01-abendkarte-tag5');
  await key(page, 'evening-home').click();
  await room('beisl-02-abendkarte-tag5-misswarning');
  await startAtEvening(page, 4, { effects: 'aus' });
  await key(page, 'evening-home').click();
  await room('beisl-03-heimabend-tag4');

  // The room at 15:00 (opening), 17:00 (the hat hangs) and 19:00.
  await beisl5([]);
  await room('beisl-04-gaststube-1500-opening');
  const s1500: EveningStep[] = [{ opening: [0] }];
  const s1700: EveningStep[] = [...s1500, { talk: 't5-schweiger', answers: [2, 0, 0] }, { talk: 't5-pepi-ruhig', answers: [0, 0] }];
  await beisl5(s1700);
  await room('beisl-05-gaststube-1700-hut');
  const s1900: EveningStep[] = [...s1700, { newspaper: true }, { talk: 't5-pepi-stammtisch', answers: [2, 0] }];
  await beisl5(s1900);
  await room('beisl-06-gaststube-1900');

  // Schweiger before and after a chalk stroke.
  await beisl5([...s1500, { talk: 't5-schweiger', answers: [] }], 'voll');
  await room('beisl-07-dialog-schweiger-vorher');
  await page.keyboard.press('3');
  await room('beisl-08-dialog-schweiger-nachher');

  // The loose version after Schmähtandler's round (fifth Achterl).
  await beisl5([...s1900, { talk: 't5-schmaehtandler', answers: [0] }]);
  await room('beisl-09-dialog-locker');

  // A hunch flying into the hand (effects „voll“), Pepi at the Stammtisch with trust 2.
  await beisl5([...s1700, { newspaper: true }, { talk: 't5-pepi-stammtisch', answers: [] }], 'voll');
  await calm(page);
  await page.keyboard.press('3');
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('beisl-10-ahnung-fliegt') });

  // The beer mat at the end, and the morning of day 6 at the desk.
  await beisl5([...s1900, { talk: 't5-schmaehtandler', answers: [0, 2, 0] }, { talk: 't5-kehrwisch', answers: [0, 0] }]);
  await room('beisl-11-bierdeckel-ende');
  await key(page, 'next-morning').click();
  await key(page, 'begin').click();
  await room('beisl-12-tag6-bierdeckel-am-tisch');
  await key(page, 'home-card').press('Enter');
  await room('beisl-13-tag6-bierdeckel-zoom');
  await page.keyboard.press('Escape');

  // Hand of the pinboard on day 7 with the hunch.
  await startAtDay(page, 7, { filed: true, effects: 'aus', evenings: { ...home4, 5: { choice: 'beisl', steps: s1900 } } });
  await key(page, 'begin').click();
  await key(page, 'pinboard').click();
  await room('beisl-14-pinnwand-tag7-ahnung');
  await page.keyboard.press('Escape');

  // The room at 1280 × 720 and 1024 × 768.
  for (const [w, hgt] of [[1280, 720], [1024, 768]] as const) {
    await page.setViewportSize({ width: w, height: hgt });
    await beisl5([...s1700, { newspaper: true }, { talk: 't5-schmaehtandler', answers: [0] }]);
    await room(`beisl-15-gaststube-${w}x${hgt}`);
  }
});

/** Neubau Akt I (Auftrag 11, SPEC 10). Output: screenshots/a11-*.png; the prologue is 60-vorspann-1 to 3. */
test('Screenshots Akt I neu (Auftrag 11)', async ({ page }) => {
  test.setTimeout(120_000);
  const room = async (name: string) => {
    await calm(page);
    await page.screenshot({ path: shot(name) });
  };
  const home5 = { 5: { choice: 'home' as const } };

  // Evening card on day 6 with the question before going home.
  await startAtEvening(page, 6, { evenings: home5, effects: 'aus' });
  await room('a11-01-abendkarte-tag6');
  await key(page, 'evening-home').click();
  await room('a11-02-abendkarte-tag6-nachfrage');

  // Day 6 at 18:00: Kehrwisch's question (Stammtischfrage).
  const at1800: EveningStep[] = [{ opening: [0] }, { newspaper: true }, { newspaper: true }, { newspaper: true }, { talk: 't6-kehrwisch', answers: [] }];
  await startAtEvening(page, 6, { phase: 'beisl', evenings: { ...home5, 6: { choice: 'beisl', steps: at1800 } }, effects: 'aus' });
  await room('a11-03-gaststube-tag6-1800-kehrwisch');

  // Day 9 at 17:00 after the Zusatzakte: Schweiger's question while the hat hangs.
  await startAtEvening(page, 9, { phase: 'beisl', evenings: { 9: { choice: 'beisl', steps: [{ opening: [0] }, { talk: 't9-schweiger', answers: [] }] } }, effects: 'aus' });
  await room('a11-04-gaststube-tag9-1700-schweiger');

  // Beer mat with five strokes: the fifth from Schmähtandler's round, no talk after it.
  const five: EveningStep[] = [
    { opening: [0] },
    { talk: 't5-pepi-ruhig', answers: [3, 3] },
    { talk: 't5-schweiger', answers: [3, 1] },
    { newspaper: true },
    { talk: 't5-schmaehtandler', answers: [1, 3, 0] },
    { talk: 't5-pepi-stammtisch', answers: [2] },
    { left: true },
  ];
  await startAtEvening(page, 5, { phase: 'mat', evenings: { 4: { choice: 'home' }, 5: { choice: 'beisl', steps: five } }, effects: 'aus' });
  await expect(page.getByTestId('big-mat')).toBeVisible();
  await room('a11-05-bierdeckel-fuenf-striche');
});
