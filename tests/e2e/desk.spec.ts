import { expect, test, type Locator, type Page } from '@playwright/test';
import { SMOKE, caseOf, freshStart, inboxCount, key, openAkte, pullOut, raw, startAtDay, stampAkte, newGame } from './helpers';

/** Auftrag 05, Etappe A: Tischplan, Mappe, Werkzeuge, Kalender (SPEC 7.1 bis 7.5, 11). */

const box = async (l: Locator) => (await l.boundingBox())!;
const center = async (l: Locator) => {
  const b = await box(l);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** Drag with the mouse from `from` (default: middle of the element) to a point. */
async function drag(page: Page, l: Locator, to: { x: number; y: number }, from?: { x: number; y: number }) {
  const a = from ?? (await center(l));
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + (to.x - a.x) / 2, a.y + (to.y - a.y) / 2, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
}
const padBox = (page: Page) => box(page.locator('.stage .pad'));
const message = (page: Page) => page.locator('.desk-message');

async function toDesk(page: Page, effects: 'aus' | 'voll' = 'aus') {
  await startAtDay(page, 1, { effects });
  await key(page, 'begin').click();
}

test('Akte aus dem Eingang auf die Unterlage ziehen; eine zweite wird abgewiesen und gleitet zurück', SMOKE, async ({ page }) => {
  await toDesk(page);
  await expect(inboxCount(page)).toHaveText('Eingang (3)');
  const pad = await padBox(page);
  await drag(page, key(page, 'stack'), { x: pad.x + pad.width * 0.6, y: pad.y + 120 });
  await expect(page.locator('.folder.open .pruefvermerk')).toHaveAttribute('data-akte', '1-1');
  await expect(inboxCount(page)).toHaveText('Eingang (2)');
  // Lies where it was dropped (right half of the pad), not at the default place.
  expect((await box(page.locator('.folder.open'))).x).toBeGreaterThan(pad.x + pad.width * 0.25);

  const top = key(page, 'stack');
  const before = await box(top);
  await drag(page, top, { x: pad.x + 300, y: pad.y + 500 });
  await expect(message(page)).toHaveText('Es liegt schon eine Akte am Tisch. Erst ablegen.');
  await expect(page.locator('.folder.open')).toHaveCount(1);
  const after = await box(key(page, 'stack'));
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  // A click is refused as well.
  await key(page, 'stack').click();
  await expect(page.locator('.folder')).toHaveCount(3); // the open one and two in the inbox
  await expect(page.locator('.pruefvermerk')).toHaveAttribute('data-akte', '1-1');
});

test('Unterlagen herausziehen und auf die Tasche zurückziehen; Schließen holt alle zurück', SMOKE, async ({ page }) => {
  await toDesk(page);
  await openAkte(page);
  const pad = await padBox(page);
  const p0 = key(page, 'paper-0');
  await expect(p0).toHaveClass(/in-pocket/);
  // Out of the pocket by dragging at its title strip.
  const t0 = await box(p0);
  await drag(page, p0, { x: pad.x + pad.width - 200, y: pad.y + 420 }, { x: t0.x + 40, y: t0.y + 6 });
  await expect(p0).toHaveClass(/loose/);
  // Back onto the pocket.
  const pocket = await center(page.locator('.pocket'));
  await drag(page, p0, pocket, { x: (await box(p0)).x + 60, y: (await box(p0)).y + 12 });
  await expect(p0).toHaveClass(/in-pocket/);
  // Click and Enter take papers out to a free place next to the folder.
  await pullOut(page, 1);
  await key(page, 'paper-2').focus();
  await page.keyboard.press('Enter');
  await expect(key(page, 'paper-2')).toHaveClass(/loose/);
  await expect(page.locator('.paper.loose')).toHaveCount(2);
  // Closing: every paper back in the pocket, none stays on the pad; the folder stays closed on the desk.
  await key(page, 'close-akte').click();
  await expect(page.locator('.folder.on-desk')).toBeVisible();
  await expect(page.locator('.stage .paper.doc')).toHaveCount(0);
  await key(page, 'folder').click();
  await expect(page.locator('.paper.loose')).toHaveCount(0);
  await expect(page.locator('.pocket .paper')).toHaveCount(3);
});

test('Ausgangskorb: offene und ungestempelte Akte werden abgewiesen, gestempelte zugeklappte angenommen', async ({ page }) => {
  await toDesk(page);
  await openAkte(page);
  const outbox = await center(page.locator('.outbox-zone'));
  const bar = await box(page.locator('.folder-bar'));
  await drag(page, page.locator('.folder.open'), outbox, { x: bar.x + 120, y: bar.y + bar.height / 2 });
  await expect(message(page)).toHaveText('Erst die Akte schließen. Die Unterlagen kommen dabei zurück in die Mappe.');
  await expect(page.locator('.folder.open')).toBeVisible();
  await key(page, 'close-akte').click();
  await drag(page, key(page, 'folder'), outbox);
  await expect(message(page)).toHaveText('Erst stempeln, dann ablegen.');
  await expect(page.locator('.folder.on-desk')).toBeVisible();
  // Stamping needs the open folder.
  await key(page, 'stamp-bescheid').click();
  await expect(message(page)).toHaveText('Zum Stempeln muss eine Akte offen am Tisch liegen.');
  await key(page, 'folder').click();
  await key(page, 'pos-p1-anerkennen').click();
  await key(page, 'pos-p2-streichen').click();
  await stampAkte(page, 'bescheid');
  await key(page, 'stamp-bescheid').click();
  await expect(message(page)).toHaveText('Die Akte ist schon gestempelt. Der Stempel ist endgültig.');
  await key(page, 'close-akte').click();
  await expect(page.locator('.folder.on-desk')).toHaveAttribute('aria-label', `Akte 1-1, ${caseOf('1-1').taxpayer.name}, gestempelt mit Bescheid`);
  await drag(page, key(page, 'folder'), outbox);
  await expect(page.locator('.folder.on-desk')).toHaveCount(0);
  await expect(page.locator('.outbox-count')).toHaveText('1');
  await expect(inboxCount(page)).toHaveText('Eingang (2)');
});

test('Tag 1: auch am Tisch keine Inhalte gesperrter Regeln im DOM', async ({ page }) => {
  await freshStart(page);
  await newGame(page);
  await key(page, 'begin').click();
  await key(page, 'codex-book').click();
  await expect(page.locator('.desk-book .page.shown')).toHaveCount(2);
  const all = await page.evaluate(() => {
    const attrs = [...document.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => a.value));
    return `${document.documentElement.textContent}\n${attrs.join('\n')}`;
  });
  for (const r of raw.rules.filter((x: { day: number }) => x.day > 1)) {
    expect(all).not.toContain(r.title);
    expect(all).not.toContain(r.text);
    expect(all).not.toContain(`regel-${r.id}`);
  }
});

// The tightest window only; the others are roomier.
for (const [w, h] of [[1024, 768]] as const) {
  test(`${w} × ${h}: der ganze Tisch passt ins Fenster, Akte, Kodex und Kalender liegen nebeneinander`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    // The evening before in the Beisl: the beer mat is the home card (SPEC 7.9).
    await startAtDay(page, 4, { effects: 'aus', evenings: { 3: { choice: 'beisl', steps: [{ opening: [] }, { left: true }] } } });
    await key(page, 'begin').click();
    const stage = await box(page.locator('.stage'));
    expect(stage.x).toBeGreaterThanOrEqual(0);
    expect(stage.y).toBeGreaterThanOrEqual(0);
    expect(stage.x + stage.width).toBeLessThanOrEqual(w + 0.5);
    expect(stage.y + stage.height).toBeLessThanOrEqual(h + 0.5);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([w, h]);
    // Every control of the rails is inside the window.
    for (const k of ['stack', 'codex-book', 'calendar-tool', 'stamp-bescheid']) {
      const b = await box(key(page, k));
      expect(b.x + b.width, k).toBeLessThanOrEqual(w);
      expect(b.y + b.height, k).toBeLessThanOrEqual(h);
    }
    await openAkte(page);
    await key(page, 'codex-book').click();
    await key(page, 'calendar-tool').click();
    const rects = await Promise.all(['.folder.open', '.desk-book', '.calendar-open'].map((s) => box(page.locator(s))));
    const pad = await padBox(page);
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(pad.x - 0.5);
      expect(r.y).toBeGreaterThanOrEqual(pad.y - 0.5);
      expect(r.x + r.width).toBeLessThanOrEqual(pad.x + pad.width + 0.5);
      expect(r.y + r.height).toBeLessThanOrEqual(pad.y + pad.height + 0.5);
    }
    const overlap = (a: (typeof rects)[number], b: (typeof rects)[number]) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlap(rects[0]!, rects[1]!), 'Akte und Kodex').toBe(false);
    expect(overlap(rects[0]!, rects[2]!), 'Akte und Kalender').toBe(false);
    expect(overlap(rects[1]!, rects[2]!), 'Kodex und Kalender').toBe(false);
    // Wall clock and home card (SPEC 7.9): whole in the window, over no drop zone; the home card lies on the pad, free of what glides there.
    const clock = await box(page.getByTestId('wall-clock'));
    const home = await box(key(page, 'home-card'));
    for (const [name, r] of [['Uhr', clock], ['Zuhause-Karte', home]] as const) {
      expect(r.x, name).toBeGreaterThanOrEqual(0);
      expect(r.y, name).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width, name).toBeLessThanOrEqual(w);
      expect(r.y + r.height, name).toBeLessThanOrEqual(h);
    }
    for (const sel of ['.inbox-slot', '.rack', '.outbox-zone', '.drawer-handle', '.tool-slot, .tool.closed']) {
      for (const z of await page.locator(sel).all()) {
        const zr = await box(z);
        expect(overlap(clock, zr), `Uhr über ${sel}`).toBe(false);
        expect(overlap(home, zr), `Zuhause-Karte über ${sel}`).toBe(false);
      }
    }
    expect(overlap(clock, pad), 'Uhr über der Unterlage').toBe(false);
    expect(home.x).toBeGreaterThanOrEqual(pad.x - 0.5);
    expect(home.y + home.height).toBeLessThanOrEqual(pad.y + pad.height + 0.5);
    for (const r of rects) expect(overlap(home, r), 'Zuhause-Karte unter einem Werkzeug').toBe(false);
  });
}
