import { expect, test, type Page } from '@playwright/test';
import { SMOKE, dragTo, enter, key, openAkte, raw, solutionFor, startAtDay } from './helpers';

/**
 * Pinnwand mit Fragen und Lade (SPEC 4, 5, 7.6, 7.7, 11, Auftrag 06). Every
 * test starts from a save on its day; none plays days through.
 */

type Q = { id: string; text: string; answer: { text: string } };
const questions: Q[] = raw.days.flatMap((d: { questions?: Q[] }) => d.questions ?? []);
const q = (id: string) => questions.find((x) => x.id === id)!;
const ES118 = '7-3|Rechnung Eventservice GmbH|Rechnungsnummer';
const WOLF = '2-4|Arbeitnehmerveranlagung 2025|Arbeitgeber';
const STAMP_10_4 = '10-4|@representative';
const card = (page: Page, k: string) => key(page, `card-${k}`);
const question = (page: Page, id: string) => key(page, `q-${id}`);
const message = (page: Page) => page.locator('.desk-message');

/** Opens the Akte on top, solves it and files it. */
async function solveTop(page: Page) {
  const id = await openAkte(page);
  await enter(page, id, solutionFor(id));
  return id;
}

test('q1 an Tag 7: 7-3 ablegen, Hinweis auf q1 ziehen, q2 taucht auf', SMOKE, async ({ page }) => {
  await startAtDay(page, 7, { filed: true, queue: ['7-3', '7-1'] });
  // The new question comes as a note at the start of the day (SPEC 4.9).
  await expect(page.locator('.question-notice')).toContainText(q('q1').text);
  await expect(page.locator('.pinboard-unlock')).toBeVisible();
  await key(page, 'begin').click();
  await expect(key(page, 'pinboard')).toBeVisible();
  await expect(key(page, 'pinboard').locator('.cork-count')).toHaveCount(0);

  await solveTop(page);
  await expect(message(page)).toContainText('ES-2025-118');
  await expect(key(page, 'pinboard').locator('.cork-count')).toBeVisible();

  await key(page, 'pinboard').click();
  const dialog = page.locator('dialog.pinboard-dialog');
  await expect(dialog).toBeVisible();
  await expect(question(page, 'q1')).toContainText('1 von 2');
  await expect(card(page, ES118)).toContainText('ES-2025-118');
  const to = (await question(page, 'q1').boundingBox())!;
  await dragTo(page, card(page, ES118), { x: to.x + to.width / 2, y: to.y + to.height / 2 });

  await expect(question(page, 'q1')).toHaveClass(/answered/);
  await expect(dialog.locator('[data-answer="q1"]')).toContainText(q('q1').answer.text);
  await expect(question(page, 'q2')).toBeVisible();
  // 2-4 lies in the outbox since day 2: its clue for q2 is in the hand at once.
  await expect(card(page, WOLF)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(key(page, 'pinboard')).toBeFocused();
});

test('Zuordnen nur mit der Tastatur, übersteht Neuladen', async ({ page }) => {
  await startAtDay(page, 7, { filed: true, queue: ['7-3', '7-1'], effects: 'aus' });
  await key(page, 'begin').click();
  await solveTop(page);
  await page.keyboard.press('p');
  await expect(question(page, 'q1')).toContainText('1 von 2');
  await card(page, ES118).focus();
  await page.keyboard.press('Enter');
  // The card is chosen, focus goes to the first open question.
  await expect(card(page, ES118)).toHaveAttribute('aria-pressed', 'true');
  await expect(question(page, 'q1')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(question(page, 'q1')).toHaveClass(/answered/);
  await expect(page.locator('[data-answer="q1"]')).toContainText(q('q1').answer.text);
  // Effects off: no animation at the answer.
  expect(await page.locator('dialog.pinboard-dialog').evaluate((d) => d.getAnimations({ subtree: true }).length)).toBe(0);
  await page.keyboard.press('p');
  await expect(page.locator('dialog.pinboard-dialog')).toHaveCount(0);

  await page.reload();
  await key(page, 'continue').click();
  await page.keyboard.press('p');
  await expect(question(page, 'q1')).toHaveClass(/answered/);
});
