import { expect, test, type Page } from '@playwright/test';
import { SMOKE, key, raw, savedState, startAtEvening } from './helpers';

/** Text of a hunch by id (SPEC 3). */
const hunch = (id: string): string => raw.hunches.find((h: { id: string }) => h.id === id).text;

/*
 * Abend im Beisl (SPEC 4.5a, 7.11, 11, Auftrag 10): evening card, the room, a
 * dialog with digits, the beer mat and the morning after. Short, with prepared
 * saves (SPEC 2). Texts are read from the JSON.
 */

const day5 = raw.days.find((d: { day: number }) => d.day === 5).evening;
const fig = (id: string) => raw.figures.find((f: { id: string }) => f.id === id);
const home4 = { 4: { choice: 'home' as const } };

const dialog = (page: Page) => page.getByTestId('beisl-dialog');
const slotNow = (page: Page) => page.getByTestId('beisl-stage');

/** Chooses answers by digit; the last reply of a talk is closed with 1 („Gespräch beenden“). */
async function say(page: Page, ...digits: number[]) {
  for (const d of digits) {
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press(String(d));
  }
}

test('Abendkarte an Tag 5, ein Gespräch mit Ziffern, Bierdeckel und am Morgen am Tisch @smoke', SMOKE, async ({ page }) => {
  await startAtEvening(page, 5, { evenings: home4, effects: 'aus' });
  const card = page.getByRole('dialog', { name: 'Feierabend: Beisl oder heim' });
  await expect(card).toContainText(day5.card);
  await expect(page.getByTestId('evening-arrival')).toHaveText('Ins Beisl käme ich um 15:00.');
  await expect(key(page, 'evening-beisl')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card).toBeVisible();
  // „Heim“ asks once (missWarning), „Doch ins Beisl“ goes there.
  await key(page, 'evening-home').click();
  await expect(page.getByTestId('miss-warning')).toHaveText(day5.missWarning);
  await key(page, 'evening-back').click();

  // The opening, then Schweiger with digits: the slate draws a stroke.
  await expect(dialog(page)).toHaveAttribute('data-figure', day5.beisl.opening.figure);
  await say(page, 1);
  await expect(slotNow(page)).toHaveAttribute('data-slot', '15:00');
  await page.getByRole('button', { name: `${fig('schweiger').name} ansprechen` }).click();
  await expect(page.getByTestId('slate')).toHaveAttribute('data-trust', '0');
  await say(page, 3);
  await expect(page.getByTestId('slate')).toHaveAttribute('data-trust', '1');
  await say(page, 1, 1, 1);
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByTestId('beisl-glasses')).toHaveAttribute('data-drunk', '1');
  await expect(slotNow(page)).toHaveAttribute('data-slot', '16:00');

  // „Heimgehen“ asks once, then the beer mat.
  await key(page, 'beisl-home').click();
  await expect(key(page, 'beisl-home')).toHaveText('Wirklich heim? Restliche Plätze verfallen');
  await key(page, 'beisl-home').click();
  await expect(page.getByTestId('mat-line')).toHaveText('Daniel geht um 16:00 hinauf. Die restlichen Plätze verfallen.');
  await expect(page.getByTestId('big-mat')).toContainText('Lade');
  await expect(page.getByTestId('big-mat')).toContainText(day5.beisl.mat.note);
  await key(page, 'next-morning').click();
  await key(page, 'begin').click();
  await expect(page.getByTestId('desk-mat')).toHaveAttribute('aria-label', /^Bierdeckel: 1 Achterl, /);
  await expect(page.locator('.desk-message')).toHaveText('Der Bierdeckel steckt jetzt am Rand der Unterlage.');
});

test('Tag 5, Ankunft 15:00 bis zum Bierdeckel: Hut um 17:00, Ahnung bei Pepi, fünftes Achterl, Neuladen im Gespräch, closeText', async ({ page }) => {
  await startAtEvening(page, 5, { phase: 'beisl', evenings: { ...home4, 5: { choice: 'beisl', steps: [] } }, effects: 'aus' });
  await say(page, 1);
  // No hat of a listener at 15:00.
  const feather = page.getByRole('img', { name: `An der Garderobe: ${fig('schmaehtandler').hat.label}` });
  await expect(feather).toHaveCount(0);
  // 15:00 Schweiger, 16:00 Pepi (trust to 2), 17:00 the newspaper.
  await page.getByRole('button', { name: `${fig('schweiger').name} ansprechen` }).click();
  await say(page, 3, 1, 1, 1);
  await page.getByRole('button', { name: `${fig('pepi').name} ansprechen` }).click();
  await say(page, 1, 1, 1);
  await expect(slotNow(page)).toHaveAttribute('data-slot', '17:00');
  await expect(feather).toBeVisible();
  await key(page, 'beisl-newspaper').click();
  await expect(page.getByTestId('beisl-ticker')).toContainText(day5.beisl.ticker[1].text);
  await expect(page.getByRole('button', { name: new RegExp(fig('schweiger').name) })).toHaveCount(0);

  // 18:00 Pepi at the Stammtisch: trust 2, the hunch A2 comes into the hand.
  await page.getByRole('button', { name: `${fig('pepi').name} ansprechen` }).click();
  await say(page, 3);
  await expect(page.getByTestId('beisl-ticker')).toContainText(hunch('A2'));
  await say(page, 1, 1);
  await expect(page.getByTestId('beisl-hand')).toContainText(hunch('A2'));

  // 19:00 Schmähtandler pays a round (fifth Achterl); a reload in the talk changes nothing.
  await page.getByRole('button', { name: `${fig('schmaehtandler').name} ansprechen` }).click();
  await say(page, 1);
  await page.reload();
  await key(page, 'continue').click();
  await expect(dialog(page)).toHaveAttribute('data-figure', 'schmaehtandler');
  await expect(page.getByTestId('beisl-glasses')).toHaveAttribute('data-drunk', '4');
  await say(page, 3, 1, 1);

  // 20:00 Kehrwisch with the fifth glass, then closing time.
  await page.getByRole('button', { name: `${fig('kehrwisch').name} ansprechen` }).click();
  await say(page, 1, 1, 1);
  await expect(page.getByTestId('mat-line')).toHaveText(day5.beisl.closeText);
  await expect(page.getByTestId('big-mat')).toHaveAttribute('aria-label', /^Bierdeckel: 5 Achterl, .*Wirte/);
  const s = await savedState(page);
  expect(s.phase).toBe('mat');
  expect(s.evenings[5].steps).toHaveLength(7);
});

test('Tag 5, Ankunft 16:00 nur mit Tastatur: Tab durch Figuren, Escape beendet ein Gespräch, Zeitung bis 21:00', async ({ page }) => {
  await startAtEvening(page, 5, { evenings: { 4: { choice: 'beisl', steps: [{ opening: [0] }, { left: true }] } }, effects: 'aus' });
  await expect(page.getByTestId('evening-arrival')).toHaveText('Ins Beisl käme ich um 16:00.');
  await page.keyboard.press('Enter');
  await say(page, 1);
  await expect(key(page, 'beisl-newspaper')).toBeFocused();
  // Back through the figures: Schweiger sits last.
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator(':focus')).toHaveAttribute('data-figure', 'schweiger');
  await page.keyboard.press('Enter');
  await say(page, 4);
  // At 16:00 the question about the drawer comes; Escape ends the talk, its slot is used.
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(slotNow(page)).toHaveAttribute('data-slot', '17:00');
  for (const at of ['17:00', '18:00', '19:00', '20:00']) {
    await expect(slotNow(page)).toHaveAttribute('data-slot', at);
    await key(page, 'beisl-newspaper').focus();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByTestId('mat-line')).toHaveText(day5.beisl.closeText);
  await expect(key(page, 'next-morning')).toBeFocused();
});
