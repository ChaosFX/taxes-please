import { expect, test, type Page } from '@playwright/test';
import { SMOKE, closeDeskEvents, enter, filedOn, key, newGame, nextDay, oneHourOn, openAkte, solutionFor, startAtDay, savedState } from './helpers';

/*
 * Uhr, Zuhause-Karte, Ereigniskarte und Dienstschluss (SPEC 7.9, 11, Auftrag 08).
 * Kurz gehalten: Tag 9 beginnt mit 9-1 bis 9-4 und einer Stunde mehr schon im
 * Ausgangskorb, so kommt die Frage nach einer einzigen Akte. Die Ereigniskarte
 * am Tagesende von Tag 9 (Zusatzakte, akt1 0.8.0) mit Tastatur und Neuladen.
 */

const clock = (page: Page) => page.getByTestId('wall-clock');
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);

/** Tag 9 vor 9-5: 7:30 + 9-1 bis 9-4 (je 6 Viertelstunden) + eine Stunde = 14:30. */
async function day9BeforeClosing(page: Page) {
  await startAtDay(page, 9, { queue: ['9-5', '9-6'], results: [...filedOn(['9-1', '9-2', '9-3', '9-4'], 9), ...oneHourOn(9)], pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }], effects: 'aus' });
  await key(page, 'begin').click();
  await expect(clock(page)).toHaveAttribute('data-time', '14:30');
  const id = await openAkte(page);
  expect(id).toBe('9-5');
  await enter(page, id, solutionFor(id));
}

test('Uhr rückt nach dem Ablegen vor @smoke', SMOKE, async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await newGame(page);
  await key(page, 'begin').click();
  await expect(clock(page)).toHaveAttribute('aria-label', /7:30/);
  const id = await openAkte(page);
  await enter(page, id, solutionFor(id));
  // 1-1 dauert an Tag 1 neun Viertelstunden.
  await expect(clock(page)).toHaveAttribute('data-time', '9:45');
  await expect(clock(page)).not.toHaveClass(/late/);
});

test('Zuhause-Karte: nach einem Abend im Beisl der Bierdeckel, zoombar mit der Tastatur', async ({ page }) => {
  await startAtDay(page, 2, { effects: 'aus', evenings: { 1: { choice: 'beisl', steps: [{ opening: [] }, { left: true }] } } });
  await key(page, 'begin').click();
  await expect(key(page, 'home-card')).toBeVisible();
  await key(page, 'home-card').press('Enter');
  await expect(page.locator('dialog.zoom .beer-mat')).toBeVisible();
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
  // The Zusatzakte at the end of the day: the option without time (it is tested below).
  await closeDeskEvents(page, 'click', 1);
  await expect(page.locator('.screen.summary')).toBeVisible();
  await expect(page.getByTestId('left-at')).toHaveText('Feierabend um 16:00');
  await nextDay(page);
  await expect(page.getByTestId('backlog-note')).toHaveText('Von gestern liegt eine Akte obenauf.');
  await key(page, 'begin').click();
  expect(await openAkte(page)).toBe('9-6');
  await enter(page, '9-6', solutionFor('9-6'));
  const s = await savedState(page);
  expect(s.late).toEqual([]);
  expect(s.results.at(-1)).toMatchObject({ akteId: '9-6', day: 10, from: 9 });
  expect(s.queue[0]).toBe('9-2/folge');
});

test('Dienstschluss an Tag 9 mit „Bleiben“: zu spät, am nächsten Morgen kein Zettel', async ({ page }) => {
  await day9BeforeClosing(page);
  await key(page, 'closing-overtime').click();
  const id = await openAkte(page);
  expect(id).toBe('9-6');
  await enter(page, id, solutionFor(id), 'click', { keepEvents: true });
  await closeDeskEvents(page, 'click', 1);
  await expect(page.getByTestId('left-at')).toHaveText('Feierabend um 16:30');
  expect((await savedState(page)).late).toEqual([9]);
  await nextDay(page);
  await expect(page.locator('.day-card h1')).toHaveText('Tag 10');
  // Akt I has no lateNote (akt1 0.8.0): the morning brings no note.
  await expect(page.locator('.day-card .note:not(.question-notice)')).toHaveCount(0);
});

test('Ereigniskarte am Tagesende mit der Tastatur, Neuladen zeigt sie bis zur Wahl, sie macht nicht zu spät', async ({ page }) => {
  await startAtDay(page, 9, { queue: ['9-6'], results: filedOn(['9-1', '9-2', '9-3', '9-4', '9-5'], 9), pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }], effects: 'aus' });
  await key(page, 'begin').click();
  await openAkte(page);
  await enter(page, '9-6', solutionFor('9-6'), 'click', { keepEvents: true });
  await expect(clock(page)).toHaveAttribute('data-time', '15:30');
  const card = page.getByRole('dialog', { name: 'Entscheidung' });
  await expect(card).toBeVisible();
  await expect(key(page, 'event-option-0')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card).toBeVisible();
  await page.reload();
  await key(page, 'continue').click();
  await expect(card).toBeVisible();
  await expect(key(page, 'event-option-0')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(key(page, 'event-option-0')).toHaveAttribute('aria-pressed', 'true');
  await expect(key(page, 'event-card-continue')).toBeFocused();
  expect(await running(page)).toBe(0);
  await page.keyboard.press('Enter');
  await expect(card).toHaveCount(0);
  await closeDeskEvents(page);
  await expect(page.locator('.screen.summary')).toBeVisible();
  await expect(page.getByTestId('left-at')).toHaveText('Feierabend um 16:30');
  const s = await savedState(page);
  expect(s.eventChoices).toEqual({ 'e-tag9-zusatzakte': 0 });
  expect(s.late).toEqual([]);
  await page.reload();
  await key(page, 'continue').click();
  await expect(card).toHaveCount(0);
});
