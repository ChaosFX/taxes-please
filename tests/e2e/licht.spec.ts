import { expect, test, type Page } from '@playwright/test';
import { SMOKE, enter, filedOn, key, oneHourOn, openAkte, solutionFor, startAtDay } from './helpers';

/*
 * Wiener Noir (SPEC 7.10, 11, Auftrag 09): das Licht folgt der Wanduhr, die
 * Lichtebenen nehmen nichts an, am Tisch gibt es keine Systemschrift und keine
 * weiße Button-Fläche. Kurz gehalten: Tag 9 mit 9-1 bis 9-4 und einer Stunde mehr im Ausgangskorb.
 */

const light = (page: Page) => page.evaluate(() => Number(document.documentElement.dataset.light));
/** The light level the colours show now (during a transition the level in between). */
const shown = (page: Page) => page.evaluate(() => Number(getComputedStyle(document.documentElement).getPropertyValue('--light')));
const paperColour = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());

/** Tag 9 mit 9-1 bis 9-4 und einer Stunde mehr abgelegt: 14:30 (das nötige Ergänzungsersuchen bei 9-2 kostet ab 0.9.0 keine Zeit). */
async function day9(page: Page, effects: 'aus' | 'voll' = 'aus') {
  const done = [...filedOn(['9-1', '9-2', '9-3', '9-4'], 9), ...oneHourOn(9)];
  await startAtDay(page, 9, { queue: ['9-5', '9-6'], results: done, pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }], effects });
  await key(page, 'begin').click();
  await expect(page.getByTestId('wall-clock')).toHaveAttribute('data-time', '14:30');
}

test('Licht rückt beim Ablegen weiter, bei „aus“ ohne Übergang, Regen nur bei „voll“ @smoke', SMOKE, async ({ page }) => {
  // Story screens lie in the lamp light (level 1); the desk starts at the level of the saved clock.
  await startAtDay(page, 9, { effects: 'aus' });
  expect(await light(page)).toBe(1);
  await day9(page);
  // April curve: 14:00 → 1, 16:00 → 1.2, so 14:30 → 1.05.
  expect(await light(page)).toBeCloseTo(1.05, 3);
  expect(await shown(page)).toBeCloseTo(1.05, 3);
  const before = await paperColour(page);
  const id = await openAkte(page);
  // Opening, the codex and the calculator do not move the light.
  await page.keyboard.press('k');
  await page.keyboard.press('Escape');
  expect(await light(page)).toBeCloseTo(1.05, 3);
  await enter(page, id, solutionFor(id));
  // 9-5 takes six quarters: 16:00 → 1.2.
  await expect(page.getByTestId('wall-clock')).toHaveAttribute('data-time', '16:00');
  const after = 1.2;
  expect(await light(page)).toBeCloseTo(after, 3);
  // „aus“: the colours jump at once, nothing animates.
  expect(await shown(page)).toBeCloseTo(after, 3);
  expect(await paperColour(page)).not.toBe(before);
  await expect(page.locator('.atmosphere')).not.toHaveClass(/raining/);
  await key(page, 'closing-overtime').click();
  await expect(page.locator('.atmosphere')).toHaveAttribute('aria-hidden', 'true');
});
