import { expect, test, type Page } from '@playwright/test';
import { SMOKE, enter, freshStart, key, nextDay, openAkte, raw, solutionFor, startAtDay, zoomNewspaper } from './helpers';

/*
 * Auftrag 07: prologue, events at the desk during and at the end of the day,
 * clippings. Short tests from a prepared save; all texts from the JSON.
 */

type Ev = { type: string; at?: unknown; condition?: unknown; text?: string; from?: string; feature?: string; keep?: string; clipping?: { date: string; note?: string } };
const eventsOf = (day: number): Ev[] => raw.days.find((d: { day: number }) => d.day === day).storyEvents;
const prologue: { title?: string; text: string }[] = raw.prologue;
const day10 = eventsOf(10);
/** Indices of the events of day 10 right after the Akte `id`, and at the end of the day. */
const afterCase = (id: string) => day10.flatMap((e, i) => (typeof e.at === 'object' && (e.at as { case: string }).case === id ? [i] : []));
const atEnd = day10.flatMap((e, i) => (e.at === 'end' ? [i] : []));

/** Kind of an event as the overlay shows it. */
async function overlayKind(page: Page): Promise<string> {
  const card = page.locator('.desk-event-card');
  for (const [cls, kind] of [['.unlock', 'unlock'], ['.call', 'call'], ['.note', 'note'], ['.newspaper', 'newspaper'], ['.dialog', 'dialog']] as const) {
    if (await card.locator(cls).count()) return kind;
  }
  return '?';
}

test('Vorspann: drei Bildschirme mit Maus und Tastatur, Überspringen, Fortsetzen zeigt ihn nicht wieder', SMOKE, async ({ page }) => {
  await freshStart(page);
  await key(page, 'new-game').click();
  for (const [i, s] of prologue.entries()) {
    await expect(page.locator('.prologue-page h1')).toHaveText(s.title ?? '');
    await expect(page.locator('.prologue-page p')).toHaveText(s.text);
    await expect(page.locator('main.prologue')).toHaveAttribute('aria-label', 'Vorspann');
    const last = i === prologue.length - 1;
    await expect(key(page, 'prologue-next')).toHaveText(last ? 'Zum ersten Arbeitstag' : 'Weiter');
    await expect(key(page, 'prologue-skip')).toHaveCount(last ? 0 : 1);
    // First screen by click on the page, the others by keyboard.
    if (i === 0) await page.locator('.prologue-page').click();
    else {
      await expect(key(page, 'prologue-next')).toBeFocused();
      await page.keyboard.press(i === 1 ? 'Enter' : ' ');
    }
  }
  await expect(page.locator('.day-card h1')).toHaveText('Tag 1');
  await page.reload();
  await key(page, 'continue').click();
  await expect(page.locator('.day-card h1')).toHaveText('Tag 1');
  // A new game shows it again; Escape skips the rest.
  await page.reload();
  page.once('dialog', (d) => void d.accept());
  await key(page, 'new-game').click();
  await expect(page.locator('.prologue-page h1')).toHaveText(prologue[0]!.title ?? '');
  await page.keyboard.press('Escape');
  await expect(page.locator('.day-card h1')).toHaveText('Tag 1');
});

test('Ereignis nach einer Akte und am Tagesende: Neuladen zeigt nichts doppelt, alles der Reihe nach, dann Ende von Akt I', SMOKE, async ({ page }) => {
  // Day 10 (akt1 0.8.0): a call after 10-5 (one of two versions), at the end of the day what the JSON lists.
  await startAtDay(page, 10, { queue: ['10-5', '10-6'], effects: 'aus' });
  // The card of day 10 shows only the morning.
  await expect(page.locator('.day-card .call, .day-card .dialog')).toHaveCount(0);
  await key(page, 'begin').click();
  await openAkte(page);
  // Filed: the event comes at once, over the desk, which cannot be touched meanwhile.
  await enterWithoutClosing(page, '10-5');
  const overlay = page.locator('.desk-event');
  await expect(overlay).toHaveAttribute('aria-label', 'Ereignis am Tisch');
  const first = Number(await overlay.getAttribute('data-event'));
  expect(afterCase('10-5')).toContain(first);
  await expect(overlay.locator('blockquote')).toHaveText(day10[first]!.text!);
  await expect(key(page, 'event-continue')).toBeFocused();
  await expect(page.locator('.stage')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(overlay).toHaveCount(0);
  // Reload mid-day: it does not come again.
  await page.reload();
  await key(page, 'continue').click();
  await expect(page.locator('.screen.desk')).toBeVisible();
  await expect(overlay).toHaveCount(0);
  await openAkte(page);
  await enterWithoutClosing(page, '10-6');
  // End of the day: in JSON order, every event without a condition among them.
  const shown: number[] = [];
  while (await overlay.isVisible()) {
    const i = Number(await overlay.getAttribute('data-event'));
    shown.push(i);
    if (day10[i]!.text) await expect(overlay.locator('.desk-event-card')).toContainText(day10[i]!.text!);
    await key(page, 'event-continue').click();
    await expect(page.locator(`.desk-event[data-event="${i}"]`)).toHaveCount(0);
  }
  expect(shown).toEqual([...shown].sort((x, y) => x - y));
  expect(shown.every((i) => atEnd.includes(i))).toBe(true);
  for (const i of atEnd) if (!day10[i]!.condition) expect(shown).toContain(i);
  await expect(page.locator('.screen.summary')).toBeVisible();
  await nextDay(page);
  await expect(page.locator('.screen.finished h1')).toHaveText('Ende von Akt I');
});

test('Zeitungsausschnitte an Tag 4, 5 und 7 mit Datum und Randnotiz, die Morgenzeitung an 6, 8, 9 und 10 ohne', async ({ page }) => {
  for (const day of [4, 5, 6, 7, 8, 9, 10]) {
    const paper = eventsOf(day).find((e) => e.type === 'newspaper')!;
    await startAtDay(page, day, { effects: 'aus', queue: [raw.days.find((d: { day: number }) => d.day === day).cases[0]] });
    const card = page.locator('.day-card .newspaper');
    if (paper.clipping) {
      await expect(card).toHaveClass(/clipping/);
      await expect(card.locator('.clip-date')).toHaveText(`Zeitungsausschnitt vom ${paper.clipping.date}`);
      await expect(card.locator('.margin-note .hand')).toHaveText(paper.clipping.note!);
      await expect(card.locator('.margin-note .sr-only')).toHaveText(/^Randnotiz von /);
    } else {
      await expect(card).not.toHaveClass(/clipping/);
      await expect(card.locator('.clip-date, .margin-note')).toHaveCount(0);
    }
  }
  // On the desk it zooms like the paper.
  await startAtDay(page, 5, { effects: 'aus', queue: ['5-1'] });
  await key(page, 'begin').click();
  await zoomNewspaper(page);
  await expect(page.locator('dialog.zoom .newspaper.clipping .margin-note')).toBeVisible();
});

for (const size of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 1024, height: 768 },
]) {
  test(`Vorspann und Ereignis am Tisch passen bei ${size.width} × ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await freshStart(page);
    await key(page, 'new-game').click();
    for (const k of ['prologue-next', 'prologue-skip']) await expect(key(page, k)).toBeInViewport({ ratio: 0.99 });
    await expect(page.locator('.prologue-page')).toBeInViewport({ ratio: 0.99 });
    await startAtDay(page, 10, { queue: ['10-5'], effects: 'aus' });
    await key(page, 'begin').click();
    await openAkte(page);
    await enterWithoutClosing(page, '10-5');
    await expect(page.locator('.desk-event-card')).toBeVisible();
    while (await page.locator('.desk-event-card').isVisible()) {
      await expect(page.locator('.desk-event-card')).toBeInViewport({ ratio: 0.99 });
      await expect(key(page, 'event-continue')).toBeInViewport({ ratio: 0.99 });
      const i = await page.locator('.desk-event').getAttribute('data-event');
      await key(page, 'event-continue').click();
      await expect(page.locator(`.desk-event[data-event="${i}"]`)).toHaveCount(0);
    }
    await expect(page.locator('.screen.summary')).toBeVisible();
  });
}

/** Solves the Akte on the desk and files it, leaving any event at the desk open. */
async function enterWithoutClosing(page: Page, id: string) {
  const s = solutionFor(id);
  await enter(page, id, s, 'click', { keepEvents: true });
}
