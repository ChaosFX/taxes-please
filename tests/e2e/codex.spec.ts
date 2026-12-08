import { expect, test, type Page } from '@playwright/test';
import { SMOKE, key, raw, startAtDay } from './helpers';

/**
 * Auftrag 04: der Kodex als Buch (SPEC 6). Most tests run with „Effekte aus“,
 * so every page turn is immediate and positions can be measured at once.
 */

interface RawRule {
  id: string;
  day: number;
  title: string;
  text: string;
  source: string;
  sourceUrl: string;
}
const rules = raw.rules as RawRule[];
const ruleById = (id: string) => rules.find((r) => r.id === id)!;
const fold = (s: string) => s.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '');

const dialog = (page: Page) => page.locator('dialog.codex-dialog');

async function openAtDesk(page: Page, day: number, effects: 'aus' | 'reduziert' | 'voll' = 'aus') {
  await startAtDay(page, day, { effects });
  await key(page, 'begin').click();
  await page.keyboard.press('k');
  await expect(dialog(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Ids of rules lying completely inside a visible page body (and inside the window). */
function fullyVisibleRules(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const vp = document.querySelector('.book-viewport')!.getBoundingClientRect();
    for (const pg of document.querySelectorAll<HTMLElement>('.book-strip > .page.shown')) {
      if (pg.inert) continue;
      const body = pg.querySelector('.page-body')!.getBoundingClientRect();
      const left = Math.max(body.left, vp.left, 0);
      const right = Math.min(body.right, vp.right, window.innerWidth);
      const top = Math.max(body.top, vp.top, 0);
      const bottom = Math.min(body.bottom, vp.bottom, window.innerHeight);
      for (const r of pg.querySelectorAll<HTMLElement>('.rule')) {
        const b = r.getBoundingClientRect();
        if (b.width > 0 && b.left >= left - 0.5 && b.right <= right + 0.5 && b.top >= top - 0.5 && b.bottom <= bottom + 0.5) out.push(r.dataset.rule!);
      }
    }
    return out;
  });
}

/** Names of the visible pages („Seite 3“). */
function shownPages(page: Page): Promise<string[]> {
  return page.locator('.book-strip > .page.shown').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
}

/** Every block on a visible page ends inside its page body (nothing cut off at the foot). */
function cutBlocks(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const pg of document.querySelectorAll<HTMLElement>('.book-strip > .page.shown')) {
      const body = pg.querySelector('.page-body')!;
      const bottom = body.getBoundingClientRect().bottom;
      for (const b of body.children) if (b.getBoundingClientRect().bottom > bottom + 0.5) out.push(`${pg.getAttribute('aria-label')}: ${(b as HTMLElement).dataset.rule ?? (b as HTMLElement).dataset.key ?? b.className}`);
      if (body.classList.contains('overflowing')) out.push(`${pg.getAttribute('aria-label')}: overflowing`);
    }
    return out;
  });
}

test('Öffnen mit K, Blättern mit Pfeiltasten bis R9, Escape, Neuladen, wieder an derselben Stelle', SMOKE, async ({ page }) => {
  await openAtDesk(page, 10);
  await expect(page.locator('.book')).toBeFocused();
  for (let i = 0; i < 40 && !(await fullyVisibleRules(page)).includes('R9'); i++) await page.keyboard.press('ArrowLeft');
  expect(await fullyVisibleRules(page)).toContain('R9');
  const place = await shownPages(page);

  // Focus never lands on a hidden page while tabbing through the dialog.
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    const ok = await page.evaluate(() => {
      const a = document.activeElement;
      return !!a && !!a.closest('dialog.codex-dialog') && !a.closest('[inert]') && !a.closest('.page:not(.shown)');
    });
    expect(ok, `Fokus nach ${i + 1}× Tab`).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(key(page, 'codex-book')).toBeFocused();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('taxes-please/save/v1')!).codex);
  expect(saved.seenDay).toBe(10);
  expect(['R8', 'R9']).toContain(saved.lastRuleId);

  await page.reload();
  await key(page, 'continue').click();
  await expect(page.locator('.screen.desk')).toBeVisible();
  await page.keyboard.press('k');
  await expect(dialog(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await fullyVisibleRules(page)).toContain('R9');
  expect(await shownPages(page)).toEqual(place);
  // K closes again.
  await page.keyboard.press('k');
  await expect(dialog(page)).toHaveCount(0);
});

test('Suche: „abzugsfahig“ findet „abzugsfähig“, „R12“ findet R12, Klick springt und markiert', async ({ page }) => {
  await openAtDesk(page, 10);
  await key(page, 'codex-search').fill('abzugsfahig');
  const expected = rules.filter((r) => fold(`${r.title} ${r.text}`).includes('abzugsfahig')).map((r) => r.id);
  expect(expected.length).toBeGreaterThan(1);
  await expect(page.locator('.search-hit')).toHaveCount(expected.length);
  expect(await page.locator('.search-hit').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.key!.slice(4)))).toEqual(expected);
  await expect(page.locator('.book-status')).toHaveText(`${expected.length} Treffer`);
  await expect(page.locator('.search-hit').first().locator('mark.find').first()).toBeVisible();

  // A hit on the first double page (the list itself runs over several pages).
  const target = expected[1]!;
  await expect(key(page, `hit-${target}`)).toBeVisible();
  await key(page, `hit-${target}`).click();
  expect(await fullyVisibleRules(page)).toContain(target);
  const marks = page.locator(`.page.shown [data-rule="${target}"] mark.find`);
  await expect(marks.first()).toBeVisible();
  for (const m of await marks.allTextContents()) expect(fold(m)).toBe('abzugsfahig');
  expect(await marks.first().evaluate((m) => getComputedStyle(m).backgroundImage)).toContain('gradient');

  await key(page, 'codex-search').fill('R12');
  await expect(page.locator('.search-hit').first()).toHaveAttribute('data-key', 'hit-R12');
  await key(page, 'hit-R12').click();
  expect(await fullyVisibleRules(page)).toContain('R12');
  await expect(page.locator('.page.shown [data-rule="R12"] .rule-id mark.find')).toHaveText('R12');

  // Clearing brings the register back.
  await key(page, 'codex-search-clear').click();
  await expect(key(page, 'codex-search')).toHaveValue('');
  await expect(page.locator('.page.shown .front-title')).toHaveText('Inhaltsverzeichnis');
  await expect(page.locator('mark.find')).toHaveCount(0);
});


// The narrowest window only (single page); the double page has more room.
for (const size of [{ width: 390, height: 844 }]) {
  test(`Tag 10, ${size.width} × ${size.height}: jede Regel ist auf einer Seite vollständig sichtbar`, async ({ page }) => {
    await page.setViewportSize(size);
    await openAtDesk(page, 10);
    const single = size.width < 900;
    await expect(page.locator('.book-shell')).toHaveAttribute('data-mode', single ? 'single' : 'spread');
    const box = await page.locator('.book').boundingBox();
    expect(box!.width).toBeLessThanOrEqual(1120.5);
    expect(box!.height).toBeLessThanOrEqual(760.5);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(size.width);
    // Tabs and bar stay inside the window.
    for (const sel of ['.register-tabs', '.book-bar']) {
      const b = (await page.locator(sel).boundingBox())!;
      expect(b.x + b.width, sel).toBeLessThanOrEqual(size.width + 0.5);
      expect(b.y + b.height, sel).toBeLessThanOrEqual(size.height + 0.5);
    }
    expect(await shownPages(page)).toHaveLength(single ? 1 : 2);

    await page.keyboard.press('Home');
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) {
      for (const id of await fullyVisibleRules(page)) seen.add(id);
      expect(await cutBlocks(page)).toEqual([]);
      if (await key(page, 'codex-next').isDisabled()) break;
      await page.keyboard.press('ArrowRight');
    }
    expect([...seen].sort()).toEqual(rules.map((r) => r.id).sort());
  });
}

test('Kodex mit Screenreader-Struktur: Dialog, Seiten als Regionen, Griffregister', async ({ page }) => {
  await openAtDesk(page, 10);
  await expect(page.getByRole('dialog', { name: 'Kodex' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Lesezeichen' })).toBeVisible();
  await expect(page.getByRole('region', { name: /^Seite / })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Nächste Seite' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Vorige Seite' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Kodex durchsuchen' })).toBeVisible();
  // Register with roman folios, then arabic ones; each line jumps to its rule.
  await page.keyboard.press('Home');
  await expect(page.locator('.page.shown .folio').first()).toHaveText('I');
  await key(page, 'toc-R28').click();
  expect(await fullyVisibleRules(page)).toContain('R28');
  await expect(page.locator('.page.shown [data-rule="R28"] .hint-label')).toContainText('Hinweis, ohne eigenen Fall');
  await expect(page.locator('.page.shown [data-rule="R28"] .rule-foot')).toContainText('vereinfacht');
  await expect(page.locator('.page.shown [data-rule="R28"] .rule-foot a')).toHaveAttribute('href', ruleById('R28').sourceUrl);
  await expect(page.locator('.page.shown [data-rule="R28"] .rule-title')).toBeFocused();
  // The ribbon lies on the page read last when that page is open.
  await page.keyboard.press('Escape');
  await page.keyboard.press('k');
  await expect(page.locator('.ribbon')).toHaveClass(/lying/);
});
