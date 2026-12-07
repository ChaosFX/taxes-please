import { expect, test, type Page } from '@playwright/test';
import { SMOKE, enter, key, newGame, openAkte, solutionFor, startAtDay, savedState } from './helpers';

/*
 * Uhr, Zuhause-Karte, Ereigniskarte und Dienstschluss (SPEC 7.9, 11, Auftrag 08).
 * Kurz gehalten: Tag 9 beginnt mit 9-1 bis 9-4 schon im Ausgangskorb und der
 * zweiten Option der Ereigniskarte, so kommt die Frage nach einer einzigen Akte.
 */

const clock = (page: Page) => page.getByTestId('wall-clock');
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);

/** Tag 9 vor 9-5, Option 2 gewählt: 7:30 + 1:00 + 9-1 bis 9-4 (je 6 Viertelstunden, das nötige Ergänzungsersuchen bei 9-2 kostet ab 0.9.0 keine Zeit) = 14:30. */
async function day9BeforeClosing(page: Page) {
  const done = ['9-1', '9-2', '9-3', '9-4'].map((akteId) => ({ akteId, day: 9, answer: { positions: {}, stamp: solutionFor(akteId).stamp }, errors: [] }));
  await startAtDay(page, 9, { card: 1, queue: ['9-5', '9-6'], results: done, pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }], effects: 'aus' });
  await key(page, 'begin').click();
  await expect(clock(page)).toHaveAttribute('data-time', '14:30');
  const id = await openAkte(page);
  expect(id).toBe('9-5');
  await enter(page, id, solutionFor(id));
}

test('Uhr rückt nach dem Ablegen vor, Zuhause-Karte ab Tag 1 @smoke', SMOKE, async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await newGame(page);
  await key(page, 'begin').click();
  await expect(clock(page)).toHaveAttribute('aria-label', /7:30/);
  await expect(key(page, 'home-card')).toBeVisible();
  const id = await openAkte(page);
  await enter(page, id, solutionFor(id));
  // 1-1 dauert an Tag 1 neun Viertelstunden.
  await expect(clock(page)).toHaveAttribute('data-time', '9:45');
  await expect(clock(page)).not.toHaveClass(/late/);
  await key(page, 'home-card').press('Enter');
  await expect(page.locator('dialog.zoom .home-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog.zoom')).toHaveCount(0);
});

test('Dienstschluss an Tag 9 mit „Gehen“: 9-6 liegt an Tag 10 obenauf @smoke', SMOKE, async ({ page }) => {
  await day9BeforeClosing(page);
  const dialog = page.getByRole('dialog', { name: 'Dienstschluss' });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('closing-text')).toContainText('16:00');
  // Effects off: neither the clock nor the dialog move (SPEC 7.9).
  expect(await running(page)).toBe(0);
  await expect(clock(page)).toHaveClass(/late/);
  await expect(key(page, 'closing-overtime')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await key(page, 'closing-home').click();
  await expect(page.locator('.screen.summary')).toBeVisible();
  await expect(page.getByTestId('left-at')).toHaveText('Feierabend um 16:00');
  await key(page, 'advance').click();
  await expect(page.getByTestId('backlog-note')).toHaveText('Von gestern liegt eine Akte obenauf.');
  await expect(page.locator('.day-card')).not.toContainText('Mia sitzt allein');
  await key(page, 'begin').click();
  expect(await openAkte(page)).toBe('9-6');
  await enter(page, '9-6', solutionFor('9-6'));
  const s = await savedState(page);
  expect(s.late).toEqual([]);
  expect(s.results.at(-1)).toMatchObject({ akteId: '9-6', day: 10, from: 9 });
  expect(s.queue[0]).toBe('9-2/folge');
});

test('Dienstschluss an Tag 9 mit „Bleiben“: zu spät, an Tag 10 lateNote und neue Zeichnung', async ({ page }) => {
  await day9BeforeClosing(page);
  await key(page, 'closing-overtime').click();
  const id = await openAkte(page);
  expect(id).toBe('9-6');
  await enter(page, id, solutionFor(id));
  await expect(page.getByTestId('left-at')).toHaveText('Feierabend um 16:30');
  await key(page, 'advance').click();
  const note = page.locator('.day-card .note').first();
  await expect(note).toContainText('Mia sitzt allein');
  // Gerris Satz nach Option 1 fehlt.
  await expect(page.locator('.day-card')).not.toContainText('man muss nicht alles bohren');
  await key(page, 'begin').click();
  await expect(key(page, 'home-card')).toContainText('Mia sitzt allein');
  expect((await savedState(page)).late).toEqual([9]);
});

test('Ereigniskarte an Tag 9 mit der Tastatur, Neuladen zeigt sie bis zur Wahl', async ({ page }) => {
  await startAtDay(page, 9, { card: 'open', effects: 'aus' });
  const card = page.getByRole('dialog', { name: 'Entscheidung' });
  await expect(card).toBeVisible();
  await expect(key(page, 'begin')).toHaveCount(0);
  await expect(key(page, 'event-option-0')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card).toBeVisible();
  await page.reload();
  await key(page, 'continue').click();
  await expect(card).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(key(page, 'event-option-1')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(key(page, 'event-option-1')).toHaveAttribute('aria-pressed', 'true');
  await expect(key(page, 'event-card-continue')).toBeFocused();
  expect(await running(page)).toBe(0);
  await page.keyboard.press('Enter');
  await expect(card).toHaveCount(0);
  await key(page, 'begin').click();
  await expect(clock(page)).toHaveAttribute('data-time', '8:30');
  await page.reload();
  await key(page, 'continue').click();
  await expect(card).toHaveCount(0);
  expect((await savedState(page)).eventChoices).toEqual({ 'e-tag9-gerri': 1 });
});
