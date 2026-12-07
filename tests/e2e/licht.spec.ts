import { expect, test, type Page } from '@playwright/test';
import { SMOKE, enter, key, openAkte, solutionFor, startAtDay } from './helpers';

/*
 * Wiener Noir (SPEC 7.10, 11, Auftrag 09): das Licht folgt der Wanduhr, die
 * Lichtebenen nehmen nichts an, am Tisch gibt es keine Systemschrift und keine
 * weiße Button-Fläche. Kurz gehalten: Tag 9 mit 9-1 bis 9-4 im Ausgangskorb.
 */

const light = (page: Page) => page.evaluate(() => Number(document.documentElement.dataset.light));
/** The light level the colours show now (during a transition the level in between). */
const shown = (page: Page) => page.evaluate(() => Number(getComputedStyle(document.documentElement).getPropertyValue('--light')));
const paperColour = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());

/** Tag 9 mit Option 2 der Ereigniskarte und 9-1 bis 9-4 abgelegt: 14:30 (das nötige Ergänzungsersuchen bei 9-2 kostet ab 0.9.0 keine Zeit). */
async function day9(page: Page, effects: 'aus' | 'voll' = 'aus') {
  const done = ['9-1', '9-2', '9-3', '9-4'].map((akteId) => ({ akteId, day: 9, answer: { positions: {}, stamp: solutionFor(akteId).stamp }, errors: [] }));
  await startAtDay(page, 9, { card: 1, queue: ['9-5', '9-6'], results: done, pendingFollowUps: [{ akteId: '9-2/folge', day: 10 }], effects });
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

test('Regen ab Stufe 1,5 nur bei „voll“, das Licht wandert dort langsam', async ({ page }) => {
  // After „Bleiben“ at 16:00 two more Akten: 9-6 ends at 16:30 (level 1.47, no rain yet), 10-1 later; a third keeps the desk.
  const done = ['9-1', '9-2', '9-3', '9-4', '9-5'].map((akteId) => ({ akteId, day: 9, answer: { positions: {}, stamp: solutionFor(akteId).stamp }, errors: [] }));
  await startAtDay(page, 9, { card: 1, queue: ['9-6', '10-1', '10-2'], results: done, effects: 'voll', meta: { closingAsked: { day: 9, answer: 'overtime' } } });
  await key(page, 'begin').click();
  await expect(page.getByTestId('wall-clock')).toHaveAttribute('data-time', '16:00');
  for (const at of ['16:30', null]) {
    await expect(page.locator('.atmosphere')).not.toHaveClass(/raining/);
    const id = await openAkte(page);
    await enter(page, id, solutionFor(id));
    if (at) await expect(page.getByTestId('wall-clock')).toHaveAttribute('data-time', at);
  }
  const target = await light(page);
  expect(target).toBeGreaterThanOrEqual(1.5);
  // „voll“: the colours follow over about 2 s, then it rains.
  expect(await shown(page)).toBeLessThan(target);
  await expect.poll(() => shown(page), { timeout: 4000 }).toBeCloseTo(target, 2);
  await expect(page.locator('.atmosphere')).toHaveClass(/raining/);
  // Effects off: no rain.
  await page.locator('.settings summary').click();
  await key(page, 'fx-aus').check();
  await expect(page.locator('.atmosphere')).not.toHaveClass(/raining/);
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 1024, height: 768 },
]) {
  test(`Lampe und Lichtebenen überdecken keine Ablagefläche und nehmen keine Klicks an (${viewport.width} × ${viewport.height})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await startAtDay(page, 8, { effects: 'voll' });
    await key(page, 'begin').click();
    const report = await page.evaluate(() => {
      const layer = document.querySelector<HTMLElement>('.stage .atmosphere')!;
      const lamp = layer.querySelector('.desk-lamp')!.getBoundingClientRect();
      const zones = ['.pad', '.inbox-slot', '.rack', '.outbox-zone', '.pinboard-spot', '.drawer-handle', '.tool.closed'];
      const out: string[] = [];
      for (const el of layer.querySelectorAll<HTMLElement>('*')) if (getComputedStyle(el).pointerEvents !== 'none') out.push(`nimmt Klicks: ${el.getAttribute('class')}`);
      if (getComputedStyle(layer).pointerEvents !== 'none') out.push('Ebene nimmt Klicks');
      for (const sel of zones) {
        for (const z of document.querySelectorAll<HTMLElement>(`.stage ${sel}`)) {
          const r = z.getBoundingClientRect();
          // The lamp may touch an edge, but must not lie over the zone.
          const overlap = Math.min(r.right, lamp.right) - Math.max(r.left, lamp.left) > 1 && Math.min(r.bottom, lamp.bottom) - Math.max(r.top, lamp.top) > 1;
          if (overlap) out.push(`Lampe über ${sel}`);
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (hit && layer.contains(hit)) out.push(`Ebene über ${sel}`);
        }
      }
      const s = document.querySelector('.stage')!.getBoundingClientRect();
      if (lamp.width < 10 || lamp.top >= s.bottom || lamp.left < s.left) out.push('Lampe nicht im Bild');
      return out;
    });
    expect(report).toEqual([]);
  });
}

test('Keine Systemschrift und keine weiße Button-Fläche am Tisch und auf den Story-Bildschirmen', async ({ page }) => {
  const check = () =>
    page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('main *, main, .desk-event *')) {
        if (el.closest('.settings') || !el.getClientRects().length) continue;
        const cs = getComputedStyle(el);
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        if (hasText && /^(system-ui|-apple-system|"?Segoe UI"?|Roboto|sans-serif)/.test(cs.fontFamily)) out.push(`Systemschrift: ${el.className || el.tagName}`);
        if (el.tagName === 'BUTTON') {
          const m = cs.backgroundColor.match(/[\d.]+/g)!.map(Number);
          if (m.length === 3 || m[3]! > 0.5) if (m[0]! >= 245 && m[1]! >= 245 && m[2]! >= 245) out.push(`weiße Fläche: ${el.dataset.key ?? el.className}`);
        }
      }
      return out;
    });
  await startAtDay(page, 8, { effects: 'aus' });
  expect(await check()).toEqual([]);
  await key(page, 'begin').click();
  await openAkte(page);
  await key(page, 'calc-tool').click();
  await key(page, 'calendar-tool').click();
  expect(await check()).toEqual([]);
});
