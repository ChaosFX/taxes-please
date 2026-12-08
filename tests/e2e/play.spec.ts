import { expect, test, type Page } from '@playwright/test';
import { LONG, SMOKE, closeDeskEvents, drawUntil, enter, fileAkte, freshStart, key, longTest, markKey, openAkte, playDay, pullOut, raw, solutionFor, stampAkte, startAtDay, nextDay, newGame } from './helpers';

const FOLLOW_UP_DAYS: Record<number, string> = { 4: '3-4/folge', 5: '4-1/folge', 6: '5-3/folge', 7: '6-3/folge', 8: '7-3/folge', 10: '9-2/folge' };
/** Events on the card of the day: those without `at` (later ones appear at the desk, Auftrag 07). */
const eventsOf = (day: number): { type: string; feature?: string; at?: unknown }[] => raw.days.find((d: { day: number }) => d.day === day).storyEvents.filter((e: { at?: unknown }) => e.at === undefined);

/**
 * Akt I all the way through (SPEC 11), once: day by day alternately with the mouse
 * by dragging (Akte onto the pad, papers out of the pocket, Akte into the outbox)
 * and with the keyboard only, with a reload every third day. Every day ends with
 * its evening: home, on day 5 and 9 the Beisl, home right after the opening.
 */
test('Akt I richtig durchspielen, abwechselnd Maus mit Ziehen und nur Tastatur, mit Neuladen: null Fehler an allen zehn Tagen, dann „Ende von Akt I“', LONG, async ({ page }) => {
  longTest(300_000);
  await freshStart(page);
  await newGame(page);
  for (let day = 1; day <= 10; day++) {
    const way = day % 2 ? 'drag' : 'keys';
    await expect(page.locator('.day-card h1')).toHaveText(`Tag ${day}`);
    // Story events of the day appear as in the JSON.
    const events = eventsOf(day);
    await expect(page.locator('.day-card .newspaper')).toHaveCount(events.filter((e) => e.type === 'newspaper').length);
    await expect(page.locator('.day-card .call')).toHaveCount(events.filter((e) => e.type === 'call').length);
    await expect(page.locator('.day-card .calculator-unlock')).toHaveCount(events.some((e) => e.type === 'unlock' && e.feature === 'calculator') ? 1 : 0);

    await playDay(page, { reloadAfter: day % 3 === 0 ? 2 : undefined, way });
    await expect(page.getByTestId('errors-total')).toHaveText('Keine Fehler.');
    await expect(page.locator('.result')).toHaveCount(raw.days[day - 1].cases.length + (FOLLOW_UP_DAYS[day] ? 1 : 0));
    if (FOLLOW_UP_DAYS[day]) await expect(page.locator('.result').first()).toHaveAttribute('data-akte', FOLLOW_UP_DAYS[day]!);
    await nextDay(page, day === 5 || day === 9 ? 'beisl' : 'home', way);
  }
  await expect(page.locator('.screen.finished h1')).toHaveText('Ende von Akt I');
  const rows = page.locator('.overview tbody tr');
  await expect(rows).toHaveCount(10);
  for (let i = 0; i < 10; i++) await expect(rows.nth(i)).toHaveText(`${i + 1}0`);
  // The game stays there, also after a reload.
  await page.reload();
  await key(page, 'continue').click();
  await expect(page.locator('.screen.finished h1')).toHaveText('Ende von Akt I');
});

/** Day `day` with only the Akte `akteId` in the stack, `wrong` for it; returns its error lines. */
async function oneWrong(page: Page, day: number, akteId: string, wrong: (s: ReturnType<typeof solutionFor>) => ReturnType<typeof solutionFor>) {
  await startAtDay(page, day, { queue: [akteId] });
  await playDay(page, { answer: (id) => (id === akteId ? wrong(solutionFor(id)) : solutionFor(id)) });
  await expect(page.getByTestId('errors-total')).toHaveText('Fehler heute: 1');
  return page.locator(`.result[data-akte="${akteId}"] .errors li`);
}

test('falscher Betrag: genau ein Fehler mit eingegebenem und richtigem Betrag', SMOKE, async ({ page }) => {
  const errs = await oneWrong(page, 8, '8-1', (s) => ({ ...s, amounts: { ...s.amounts, d1: '301' } }));
  await expect(errs).toHaveText(['Kamera: Absetzung 2025: 301,00 € → 300,00 €']);
  const result = page.locator('.result[data-akte="8-1"]');
  await expect(result.locator('.given').first()).toHaveText('Ihr Betrag: 301,00 €');
});

test('Gegenüberstellung: b vor a zählt, Verschieben im selben Papier, Paare bleiben beim Zurücklegen, auch ohne Widersprüche', async ({ page }) => {
  await startAtDay(page, 5, { effects: 'aus' });
  await drawUntil(page, '5-3');
  const w = solutionFor('5-3').marks[0]!;
  const s53 = solutionFor('5-3');
  for (const [d, v] of Object.entries(s53.decisions)) await key(page, `dec-${d}-${v}`).click();
  // Without the stamp there is nothing to mark (SPEC 4).
  await expect(page.locator('.mark-line, [data-key="mark-area"]')).toHaveCount(0);
  for (let i = 0; i < 6; i++) await pullOut(page, i);
  await key(page, 'stamp-ergaenzung').click();
  await expect(page.locator('.mark-area h3')).toHaveText('Gegenüberstellung');
  await expect(page.locator('.mark-area .optional')).toHaveText('Sie können auch ohne Gegenüberstellung stempeln.');
  // A second click in the same paper moves the first choice; a click on it takes it back.
  const [b, a] = [markKey('5-3', w.b), markKey('5-3', w.a)];
  const other = `${b.split('-').slice(0, 2).join('-')}-1`;
  await key(page, b).click();
  await expect(key(page, b)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('tr.selected')).toHaveCount(1);
  await key(page, other).click();
  await expect(key(page, other)).toHaveAttribute('aria-pressed', 'true');
  await expect(key(page, b)).toHaveAttribute('aria-pressed', 'false');
  await key(page, other).click();
  await expect(page.locator('tr.selected')).toHaveCount(0);
  // b before a, by clicking anywhere in the row; the same pair again the other way round changes nothing.
  await key(page, b).locator('xpath=ancestor::tr').locator('td').click();
  await key(page, a).click();
  await expect(page.locator('.mark-count')).toHaveText('Markierte Widersprüche: 1');
  await key(page, a).click();
  await key(page, b).click();
  await expect(page.locator('.mark-list li')).toHaveCount(1);
  await expect(page.locator('.paper.doc tr.marked .mark-no')).toHaveText(['1', '1']);
  // Putting the stamp back keeps the pair; the list can still remove it.
  await page.keyboard.press('Escape');
  await expect(page.locator('.mark-area, .mark-line')).toHaveCount(0);
  await expect(page.locator('.paper.doc tr.marked')).toHaveCount(2);
  await key(page, 'mark-remove-0').click();
  await expect(page.locator('.paper.doc tr.marked')).toHaveCount(0);
  await key(page, 'stamp-ergaenzung').click();
  await key(page, b).click();
  await key(page, a).click();
  await key(page, 'stamp-field').click();
  await expect(page.locator('.stamp-imprint')).toBeVisible();
  await fileAkte(page);
  // 5-4 has no contradiction: the area opens all the same.
  await openAkte(page);
  await key(page, 'stamp-ergaenzung').click();
  await expect(key(page, 'mark-area')).toBeVisible();
  await page.keyboard.press('Escape');
  await enter(page, '5-4', solutionFor('5-4'));
  await expect(page.getByTestId('errors-total')).toHaveText('Keine Fehler.');
});

test('Markieren und Nachfrage mit der Tastatur', async ({ page }) => {
  await startAtDay(page, 9, { queue: ['9-2'] });
  await key(page, 'begin').click();
  await openAkte(page);
  const s = solutionFor('9-2');
  /** Tabs to the element with data-key and presses `k`. Fails if unreachable. */
  const press = async (dataKey: string, k = 'Enter') => {
    for (let i = 0; i < 120; i++) {
      if ((await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.key)) === dataKey) {
        await page.keyboard.press(k);
        return;
      }
      await page.keyboard.press('Tab');
    }
    throw new Error(`${dataKey} nicht per Tastatur erreichbar`);
  };
  // Take the two papers out with Enter in the pocket.
  const docs = (await import('./helpers')).documentsOf('9-2');
  for (const r of [s.marks[0]!.a, s.marks[0]!.b]) await press(`paper-${docs.findIndex((d) => d.title === r.document)}`);
  await key(page, 'pruefvermerk').focus();
  for (const [d, v] of Object.entries(s.decisions)) await press(`dec-${d}-${v}`);
  await press('stamp-ergaenzung');
  // Taken: Gegenüberstellung above the choice of questions; the questions have focus.
  await expect(page.locator('.desk-message')).toHaveText('Stempel aufgenommen. Aufs Stempelfeld drücken, Escape legt ihn zurück.');
  await expect(page.locator('.inquiry')).toBeVisible();
  await expect(page.locator('.mark-area + .inquiry')).toHaveCount(1);
  await expect(key(page, 'inq-q1')).toBeFocused();
  // Lines by keyboard (Space and Enter); Enter on a line does not press the stamp.
  await press(markKey('9-2', s.marks[0]!.a), ' ');
  await press(markKey('9-2', s.marks[0]!.b));
  await expect(page.locator('.mark-list li')).toHaveCount(1);
  await expect(page.locator('.stamp-imprint')).toHaveCount(0);
  await key(page, 'inq-q1').focus();
  // Enter before a question is chosen does not stamp.
  await key(page, 'stamp-ergaenzung').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.stamp-imprint')).toHaveCount(0);
  await expect(key(page, 'inq-q1')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(key(page, 'inq-q1')).toHaveAttribute('aria-pressed', 'true');
  await expect(key(page, 'stamp-field')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.stamp-imprint')).toBeVisible();
  await expect(key(page, 'close-akte')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(key(page, 'folder-outbox')).toBeFocused();
  await page.keyboard.press('Enter');
  await closeDeskEvents(page);
  await expect(page.getByTestId('errors-total')).toHaveText('Keine Fehler.');
});

test('Nachfrage: Auswahl beim Aufnehmen, das Stempelfeld nimmt erst nach der Wahl an, Zurücklegen schließt sie', async ({ page }) => {
  await startAtDay(page, 6);
  await drawUntil(page, '6-3');
  // Not stamped yet: the outbox refuses the folder.
  await key(page, 'close-akte').click();
  await key(page, 'folder-outbox').click();
  await expect(page.locator('.desk-message')).toHaveText('Erst stempeln, dann ablegen.');
  await key(page, 'folder').click();
  await key(page, 'stamp-ergaenzung').click();
  await expect(key(page, 'stamp-ergaenzung')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.inquiry h3')).toHaveText('Nachfrage');
  await expect(page.locator('.inquiry-prompt')).toHaveText('Was wollen Sie klären?');
  await expect(page.locator('.inquiry .option')).toHaveCount(3);
  // The stamp field does not take the stamp before a question is chosen.
  await key(page, 'stamp-field').click();
  await expect(page.locator('.stamp-imprint')).toHaveCount(0);
  await expect(key(page, 'stamp-ergaenzung')).toHaveAttribute('aria-pressed', 'true');
  // A second click on the holder puts it back; the choice closes.
  await key(page, 'stamp-ergaenzung').click();
  await expect(page.locator('.inquiry')).toHaveCount(0);
  await expect(key(page, 'stamp-ergaenzung')).toHaveAttribute('aria-pressed', 'false');
  // Escape, a right click and a click beside the stamp field put it back as well.
  for (const back of [() => page.keyboard.press('Escape'), () => page.locator('.pocket').click({ button: 'right' }), () => page.locator('.pocket').click()]) {
    await key(page, 'stamp-ergaenzung').click();
    await expect(page.locator('.inquiry')).toBeVisible();
    await back();
    await expect(page.locator('.inquiry')).toHaveCount(0);
    await expect(page.locator('.stage')).not.toHaveClass(/carrying/);
  }
  // While carried, nothing can be dragged.
  await key(page, 'stamp-ergaenzung').click();
  const bar = (await page.locator('.folder-bar').boundingBox())!;
  await page.mouse.move(bar.x + 100, bar.y + 10);
  await page.mouse.down();
  await page.mouse.move(bar.x + 300, bar.y + 200, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('.folder.open')).toBeVisible();
  expect(Math.abs((await page.locator('.folder-bar').boundingBox())!.x - bar.x)).toBeLessThan(2);
  await stampAkte(page, 'ergaenzung', 'q1');
  await expect(page.locator('.stamp-imprint')).toHaveText('Ergänzungsersuchen');
  await expect(page.locator('.inquiry')).toHaveCount(0);
});

test('Neues Spiel fragt vor dem Überschreiben', async ({ page }) => {
  await freshStart(page);
  await newGame(page);
  await key(page, 'begin').click();
  await page.reload();
  await expect(key(page, 'continue')).toBeEnabled();
  let asked = false;
  page.once('dialog', (d) => {
    asked = true;
    void d.dismiss();
  });
  await key(page, 'new-game').click();
  expect(asked).toBe(true);
  await expect(page.locator('.screen.start')).toBeVisible();
});
