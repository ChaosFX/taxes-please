import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Timeout for a long test (they run in Chromium and Firefox only). */
export function longTest(ms: number) {
  test.setTimeout(ms);
}

/**
 * Smoke set: the only tests run in WebKit (Safari). They touch every kind of
 * interaction once; the game logic itself does not depend on the browser and
 * is covered in full by Chromium and Firefox.
 */
export const SMOKE = { tag: '@smoke' };

/** Long tests (playing all of Akt I): the CI runs them only on a push to main. */
export const LONG = { tag: '@long' };

/** Akt I straight from the JSON (independent of src/core). */
export const raw = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'fixtures', 'content', 'akt1.json'), 'utf8'));

interface LineRef {
  document: string;
  line: string;
}

export interface Solution {
  positions: Record<string, string>;
  option?: string;
  /** Option value per choice decision. */
  decisions: Record<string, string>;
  /** Amount per amount decision, as the player would type it (`4236,7`). */
  amounts: Record<string, string>;
  marks: { a: LineRef; b: LineRef }[];
  inquiry?: string;
  stamp: string;
}

/** The case of an Akte id; follow-ups carry `/folge`. */
export function caseOf(akteId: string) {
  return raw.cases.find((c: { id: string }) => c.id === akteId.replace('/folge', ''));
}

/** Correct answer for an Akte id straight from the JSON. */
export function solutionFor(akteId: string): Solution {
  const follow = akteId.endsWith('/folge');
  const k = caseOf(akteId);
  const src = follow ? k.followUp : k;
  const s: Solution = { positions: {}, decisions: {}, amounts: {}, marks: [], stamp: src.correctStamp, option: src.decision?.correct };
  for (const p of src.positions ?? []) if (p.correct !== 'offen') s.positions[p.id] = p.correct;
  for (const d of src.decisions ?? []) {
    if (d.answerType === 'amount') s.amounts[d.id] = String(d.correct).replace('.', ',');
    else if (d.correct !== 'offen') s.decisions[d.id] = d.correct;
  }
  if (!follow && src.correctStamp === 'ergaenzung') {
    s.marks = (k.discrepancies ?? []).map((w: { a: LineRef; b: LineRef }) => ({ a: w.a, b: w.b }));
    s.inquiry = k.inquiry?.correct;
  }
  return s;
}

/** Documents of the Akte as shown on the desk. */
export function documentsOf(akteId: string): { title: string; lines: [string, string][] }[] {
  const k = caseOf(akteId);
  return akteId.endsWith('/folge') ? k.followUp.documents : k.documents;
}

/** data-key of the mark button of a line (`mark-<paper>-<line>`). */
export function markKey(akteId: string, ref: LineRef): string {
  const docs = documentsOf(akteId);
  const d = docs.findIndex((x) => x.title === ref.document);
  const l = docs[d]!.lines.findIndex(([label]) => label === ref.line);
  return `mark-${d}-${l}`;
}

export async function freshStart(page: Page) {
  // Relative: stays under the Pages sub-path of baseURL.
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

export const key = (page: Page, k: string) => page.locator(`[data-key="${k}"]`);

/**
 * Double-clicks the morning paper on the desk to zoom it. WebKit's
 * `document.elementsFromPoint` misses the two-column text of the rotated paper
 * and reports `<html>`, so Playwright's hit-target check never passes there,
 * although `elementFromPoint` and real clicks hit the paper. In WebKit the check
 * is skipped; Chromium and Firefox keep it.
 */
export async function zoomNewspaper(page: Page, paper: Locator = page.locator('.stage [data-key^="newspaper-"]').first()): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit';
  await paper.dblclick({ force: webkit });
}

/** Takes the top Akte from the inbox: it opens on the desk (SPEC 7.2). Returns its id. */
export async function openAkte(page: Page): Promise<string> {
  await key(page, 'stack').click();
  await expect(page.locator('.folder.open .pruefvermerk')).toBeVisible();
  return (await page.locator('.pruefvermerk').getAttribute('data-akte'))!;
}

/** Inbox counter („Eingang (3)“). */
export const inboxCount = (page: Page) => page.getByTestId('inbox-count');

/** Clicks a paper in the pocket on its title strip (the papers overlap there); it lands next to the folder. */
export async function pullOut(page: Page, doc: number) {
  const paper = key(page, `paper-${doc}`);
  if (await paper.evaluate((el) => el.classList.contains('loose'))) return;
  await paper.click({ position: { x: 40, y: 7 } });
  await expect(paper).toHaveClass(/loose/);
  await paper.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

/**
 * Marks pairs of lines in the Gegenüberstellung (mouse, SPEC 4): the papers come
 * out of the pocket first, then the stamp „Ergänzungsersuchen“ is taken, which
 * opens the area, then the lines are clicked. The stamp stays in the hand.
 */
export async function markPairs(page: Page, akteId: string, marks: { a: LineRef; b: LineRef }[], way: Way = 'click') {
  const docs = documentsOf(akteId);
  for (const m of marks) for (const r of [m.a, m.b]) await pullOutWith(page, way, docs.findIndex((d) => d.title === r.document));
  await takeStamp(page, 'ergaenzung');
  await expect(key(page, 'mark-area')).toBeVisible();
  for (const m of marks) {
    for (const r of [m.a, m.b]) {
      const line = key(page, markKey(akteId, r));
      // The paper may lie under another one: bring it to the top first (a plain click event, no pointer press).
      await line.evaluate((el) => el.closest<HTMLElement>('.paper')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await line.click();
    }
  }
}

/** Takes a stamp from the holder unless it is already in the hand. */
export async function takeStamp(page: Page, stamp: string) {
  const btn = key(page, `stamp-${stamp}`);
  if ((await btn.getAttribute('aria-pressed')) !== 'true') await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
}

/**
 * Takes a stamp from the holder, chooses the question if given, and presses it
 * onto the stamp field of the open folder (SPEC 7.3).
 */
export async function stampAkte(page: Page, stamp: string, inquiry?: string) {
  await takeStamp(page, stamp);
  if (inquiry) await key(page, `inq-${inquiry}`).click();
  await key(page, 'stamp-field').click();
  await expect(page.locator('.stamp-imprint')).toBeVisible();
}

/** Closes the open folder (papers fly back) and puts it into the outbox with the button on its cover. */
export async function fileAkte(page: Page, keepEvents = false) {
  await key(page, 'close-akte').click();
  await expect(page.locator('.folder.on-desk')).toBeVisible();
  await key(page, 'folder-outbox').click();
  if (!keepEvents) await closeDeskEvents(page);
}

/**
 * How the player works (SPEC 11, Auftrag 05 B5):
 * - `click`: clicks only, the shortest way;
 * - `drag`: with the mouse by dragging – Akte from the inbox onto the pad, papers out
 *   of the pocket, the closed Akte into the outbox;
 * - `keys`: keyboard only – Enter, Space and typing on the focused element.
 */
export type Way = 'click' | 'drag' | 'keys';

/** Mouse drag from the middle (or `from`) of an element to a point. */
export async function dragTo(page: Page, l: Locator, to: { x: number; y: number }, from?: { x: number; y: number }) {
  const b = (await l.boundingBox())!;
  const a = from ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + to.x) / 2, (a.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
}

/** Focus by keyboard target and press a key: the element is activated with the keyboard, not the mouse. */
async function press(page: Page, k: string, keyName = 'Enter') {
  await key(page, k).focus();
  await page.keyboard.press(keyName);
}

async function openWith(page: Page, way: Way): Promise<string> {
  if (way === 'click') return openAkte(page);
  if (way === 'keys') await press(page, 'stack');
  else {
    const pad = (await page.locator('.stage .pad').boundingBox())!;
    await dragTo(page, key(page, 'stack'), { x: pad.x + 300, y: pad.y + 120 });
  }
  await expect(page.locator('.folder.open .pruefvermerk')).toBeVisible();
  return (await page.locator('.pruefvermerk').getAttribute('data-akte'))!;
}

async function pullOutWith(page: Page, way: Way, doc: number) {
  const paper = key(page, `paper-${doc}`);
  if (await paper.evaluate((el) => el.classList.contains('loose'))) return;
  if (way === 'click') return pullOut(page, doc);
  if (way === 'keys') await press(page, `paper-${doc}`);
  else {
    // Grabbed at its title strip in the pocket, dropped on the pad right of the folder.
    const b = (await paper.boundingBox())!;
    const pad = (await page.locator('.stage .pad').boundingBox())!;
    const folder = (await page.locator('.folder.open').boundingBox())!;
    const x = Math.min(pad.x + pad.width - 180, folder.x + folder.width + 60 + (doc % 2) * 60);
    await dragTo(page, paper, { x, y: pad.y + 60 + doc * 70 }, { x: b.x + 40, y: b.y + 6 });
  }
  await expect(paper).toHaveClass(/loose/);
  await paper.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

/** Enters a solution for the Akte on the desk, stamps and files it. */
export async function enter(page: Page, id: string, s: Solution, way: Way = 'click', opts: { keepEvents?: boolean } = {}) {
  const act = (k: string) => (way === 'keys' ? press(page, k) : key(page, k).click());
  for (const [pid, v] of Object.entries(s.positions)) await act(`pos-${pid}-${v}`);
  if (s.option) await act(`opt-${s.option}`);
  for (const [d, v] of Object.entries(s.decisions)) await act(`dec-${d}-${v}`);
  for (const [d, v] of Object.entries(s.amounts)) {
    if (way === 'keys') {
      await key(page, `amt-${d}`).focus();
      await page.keyboard.type(v);
    } else await key(page, `amt-${d}`).fill(v);
  }
  // Pairs are made with the stamp „Ergänzungsersuchen“ in the hand (SPEC 4).
  if (way !== 'keys' && s.marks.length) await markPairs(page, id, s.marks, way);
  const inquiry = s.stamp === 'ergaenzung' && caseOf(id).inquiry && !id.endsWith('/folge') ? s.inquiry : undefined;
  if (way === 'keys') {
    const docs = documentsOf(id);
    for (const m of s.marks) for (const r of [m.a, m.b]) await pullOutWith(page, way, docs.findIndex((d) => d.title === r.document));
    // Tab to the stamp, Enter takes it, Enter presses it (after choosing the question, focus is on the stamp field).
    await press(page, `stamp-${s.stamp}`);
    if (s.marks.length) {
      // Focus: the questions if there are any, else the Gegenüberstellung.
      await expect(key(page, inquiry ? `inq-${caseOf(id).inquiry.options[0].id}` : 'mark-area')).toBeFocused();
      for (const m of s.marks) for (const r of [m.a, m.b]) await press(page, markKey(id, r));
      if (!inquiry) await key(page, 'stamp-field').focus();
    }
    if (inquiry) await press(page, `inq-${inquiry}`);
    await expect(key(page, 'stamp-field')).toHaveClass(/ready/);
    await page.keyboard.press('Enter');
    await expect(page.locator('.stamp-imprint')).toBeVisible();
    await expect(key(page, 'close-akte')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(key(page, 'folder-outbox')).toBeFocused();
    await page.keyboard.press('Enter');
  } else {
    await stampAkte(page, s.stamp, inquiry);
    if (way === 'click') await fileAkte(page, opts.keepEvents);
    else {
      await key(page, 'close-akte').click();
      const folder = page.locator('.desk-folder');
      await expect(folder).toBeVisible();
      // Measured once the cover has closed.
      await folder.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const out = (await page.locator('.outbox-zone').boundingBox())!;
      const f = (await folder.boundingBox())!;
      await dragTo(page, folder, { x: out.x + out.width / 2, y: out.y + out.height / 2 }, { x: f.x + f.width / 2, y: f.y + 40 });
    }
  }
  await expect(page.locator('.folder.open, .desk-folder')).toHaveCount(0);
  if (!opts.keepEvents) await closeDeskEvents(page, way === 'keys' ? 'keys' : 'click');
}

/**
 * Closes the events that appear at the desk after filing an Akte or at the end
 * of the day (SPEC 7.8), one after the other. Returns their texts.
 */
export async function closeDeskEvents(page: Page, way: 'click' | 'keys' = 'click', option = 0): Promise<string[]> {
  const seen: string[] = [];
  // Story events; an event card at the desk (e.g. at the end of a day) gets `option`.
  const overlay = page.locator('.desk-event[data-event]');
  const card = page.locator('[data-event-card]');
  // An event comes right after the render that files the Akte.
  await page.waitForTimeout(30);
  for (;;) {
    if (await card.isVisible()) {
      seen.push((await card.innerText()).trim());
      await chooseCard(page, option);
      continue;
    }
    if (!(await overlay.isVisible())) break;
    const index = await overlay.getAttribute('data-event');
    seen.push((await overlay.locator('.desk-event-card').innerText()).trim());
    if (way === 'keys') {
      await expect(key(page, 'event-continue')).toBeFocused();
      await page.keyboard.press('Enter');
    } else await key(page, 'event-continue').click();
    await expect(page.locator(`.desk-event[data-event="${index}"]`)).toHaveCount(0);
  }
  return seen;
}

/** Draws the next Akte and solves it. Returns its id. */
export async function solveNext(page: Page, answer: (id: string) => Solution = solutionFor, way: Way = 'click'): Promise<string> {
  const id = await openWith(page, way);
  await enter(page, id, answer(id), way);
  return id;
}

/** An event card on the day card gets option `option` (default the first, SPEC 11), then „Weiter“. */
export async function chooseCard(page: Page, option = 0) {
  await key(page, `event-option-${option}`).click();
  await key(page, 'event-card-continue').click();
  await expect(page.locator('[data-event-card]')).toHaveCount(0);
}

export async function playDay(page: Page, opts: { reloadAfter?: number; answer?: (id: string) => Solution; way?: Way; option?: number } = {}) {
  if (await page.locator('[data-event-card]').isVisible()) await chooseCard(page, opts.option);
  await key(page, 'begin').click();
  let n = 0;
  while (await page.locator('.screen.desk').isVisible()) {
    await solveNext(page, opts.answer, opts.way);
    n++;
    if (opts.reloadAfter === n) {
      await page.reload();
      await key(page, 'continue').click();
    }
  }
  await expect(page.locator('.screen.summary')).toBeVisible();
}

/**
 * Starts at the beginning of `day` with a clean record, as if days before were
 * played perfectly: a save in the format of src/core (version 2) is put into
 * localStorage. Follow-ups due that day come first; tools unlocked so far are on.
 */
export interface StartOpts {
  effects?: 'aus' | 'reduziert' | 'voll';
  codex?: { lastRuleId: string; seenDay: number };
  /** All Akten of the days before lie in the outbox, solved correctly (for the pinboard). */
  filed?: boolean;
  /** Stack of the day instead of the one from the content (e.g. one Akte only). */
  queue?: string[];
  /** Pinboard state of the save (SPEC 9). */
  board?: object;
  /** Events with `at` already shown, per day (SPEC 9); their unlocks count as done. */
  eventsShown?: Record<number, number[]>;
  /**
   * Event cards (SPEC 4c): by default every card up to and including `day` is
   * chosen with its first option (as a perfect player would). `'open'`: the card
   * of `day` waits for a choice. A number: that option for the cards of `day`.
   */
  card?: 'open' | number;
  /** Results already filed (e.g. earlier Akten of the same day), replacing `filed`. */
  results?: object[];
  /** Follow-ups earned before (SPEC 4.6). */
  pendingFollowUps?: { akteId: string; day: number }[];
  /** Evenings of the save (SPEC 9), e.g. day 5 in the Beisl. */
  evenings?: Record<number, { choice: 'beisl' | 'home'; steps?: EveningStep[] }>;
  /** Metagame of the save (SPEC 9), e.g. a late day or a backlog. */
  meta?: { late?: number[]; backlog?: { akteId: string; day: number }[]; closingAsked?: { day: number; answer: string } | null };
}

/** Choices and flags of the event cards up to `day`, as `startAtDay` saves them. */
function cardChoices(day: number, card: StartOpts['card']) {
  const eventChoices: Record<string, number> = {};
  const flags: string[] = [];
  for (const d of raw.days) {
    if (d.day > day || (d.day === day && card === 'open')) continue;
    for (const e of d.storyEvents) {
      if (e.type !== 'event') continue;
      // A card later in the start day comes at the desk (e.g. at the end of day 9, akt1 0.8.0), unless an option is given.
      if (d.day === day && e.at !== undefined && e.at !== 'start' && typeof card !== 'number') continue;
      const option = d.day === day && typeof card === 'number' ? card : 0;
      eventChoices[e.id] = option;
      for (const f of e.options[option].sets) if (!flags.includes(f)) flags.push(f);
    }
  }
  return { eventChoices, flags };
}

export async function startAtDay(page: Page, day: number, opts: StartOpts = {}) {
  await loadSave(page, saveFor(day, opts));
  await expect(page.locator('.day-card h1')).toHaveText(`Tag ${day}`);
}

/** The steps of an evening in the Beisl as saved (SPEC 9). */
export type EveningStep = { opening: number[] } | { talk: string; answers: number[]; escaped?: true } | { newspaper: true } | { fifth: 'accept' | 'decline' } | { left: true };

/**
 * Starts after the summary of `day`, all its Akten solved: on the evening card,
 * or (with `evenings[day]`) at home, in the Beisl or on the beer mat (SPEC 4.5a, 9).
 * `evenings` holds the evenings of the days before as well (e.g. day 4 „home“).
 */
export async function startAtEvening(page: Page, day: number, opts: StartOpts & { phase?: 'evening' | 'home' | 'beisl' | 'mat' } = {}) {
  // The day is over: its event cards are chosen (default the first option).
  const save = { ...saveFor(day, { filed: true, card: 0, ...opts }), phase: opts.phase ?? 'evening', queue: [], results: opts.results ?? filedBefore(day + 1), evenings: opts.evenings ?? {} };
  await loadSave(page, save);
}

async function loadSave(page: Page, save: object) {
  await page.goto('./');
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('taxes-please/save/v1', JSON.stringify(s));
  }, save);
  await page.reload();
  await key(page, 'continue').click();
}

function saveFor(day: number, opts: StartOpts) {
  const tools: string[] = [];
  for (const d of raw.days) {
    if (d.day > day) continue;
    d.storyEvents.forEach((e: { type: string; feature: string; at?: unknown }, i: number) => {
      // Unlocks later in the day count only once shown (Auftrag 07).
      const shown = d.day < day || e.at === undefined || e.at === 'start' || (opts.eventsShown?.[d.day] ?? []).includes(i);
      if (e.type === 'unlock' && shown && !tools.includes(e.feature)) tools.push(e.feature);
    });
  }
  const followUps = raw.cases
    .filter((c: { followUp?: { arrivesOnDay: number } }) => c.followUp?.arrivesOnDay === day)
    .map((c: { id: string }) => `${c.id}/folge`);
  const queue = opts.queue ?? [...followUps, ...raw.days.find((d: { day: number }) => d.day === day).cases];
  const results = opts.results ?? (opts.filed ? filedBefore(day) : []);
  const save = {
    version: 2,
    day,
    phase: 'intro',
    queue,
    current: null,
    results,
    ...(opts.board ? { board: opts.board } : {}),
    ...(opts.eventsShown ? { eventsShown: opts.eventsShown } : {}),
    pendingFollowUps: opts.pendingFollowUps ?? [],
    tools,
    ...cardChoices(day, opts.card),
    meters: { rating: 0, gerri: 0, home: 0 },
    late: opts.meta?.late ?? [],
    backlog: opts.meta?.backlog ?? [],
    closingAsked: opts.meta?.closingAsked ?? null,
    settings: { effects: opts.effects ?? 'voll', volume: 0.7, music: 0.5 },
    // Without `codex` unless given: like a save from before SPEC 0.3.2.
    ...(opts.codex ? { codex: opts.codex } : {}),
    ...(opts.evenings ? { evenings: opts.evenings } : {}),
  };
  return save;
}

/** Results of all Akten (and follow-ups) of the days before `day`, solved correctly. */
function filedBefore(day: number) {
  const out: { akteId: string; day: number; answer: object; errors: [] }[] = [];
  for (const d of raw.days) {
    if (d.day >= day) continue;
    const follow = raw.cases.filter((c: { followUp?: { arrivesOnDay: number } }) => c.followUp?.arrivesOnDay === d.day).map((c: { id: string }) => `${c.id}/folge`);
    for (const id of [...follow, ...d.cases]) out.push({ akteId: id, day: d.day, answer: { positions: {}, stamp: solutionFor(id).stamp }, errors: [] });
  }
  return out;
}

/** Results of the Akten `ids` filed correctly on `day` (for a prepared save). */
export const filedOn = (ids: string[], day: number) => ids.map((akteId) => ({ akteId, day, answer: { positions: {}, stamp: solutionFor(akteId).stamp }, errors: [] }));

/**
 * One hour more on the clock of `day`, independent of the story: two follow-ups
 * (two quarter hours each, `clock.followUpTime`) filed that day. Tests of the
 * clock, the light and the closing time use it instead of an event card.
 */
export const oneHourOn = (day: number) => filedOn(['3-4/folge', '4-1/folge'], day);

/** Saved game state from localStorage. */
export const savedState = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('taxes-please/save/v1') ?? 'null'));

/** Draws Akten (solving those before) until `id` is on the desk. */
export async function drawUntil(page: Page, id: string) {
  await key(page, 'begin').click();
  for (;;) {
    const current = await openAkte(page);
    if (current === id) return;
    await enter(page, current, solutionFor(current));
  }
}

/** „Neues Spiel“ and past the prologue (SPEC 4.1a) to the card of day 1. */
export async function newGame(page: Page) {
  await key(page, 'new-game').click();
  await key(page, 'prologue-skip').click();
  await expect(page.locator('.day-card h1')).toHaveText('Tag 1');
}

/** A button by click, or with the keyboard only (focus, Enter). */
const use = (page: Page, k: string, way: Way) => (way === 'keys' ? press(page, k) : key(page, k).click());

/**
 * After „Feierabend“ of a day with an evening (SPEC 4.5a): `home` goes home
 * (past `missWarning`), `beisl` answers the opening and goes home at once, both
 * on to the next morning.
 */
/** From the summary to the next day card: „Feierabend“, then the evening (default: home). */
export async function nextDay(page: Page, choice: 'home' | 'beisl' = 'home', way: Way = 'click') {
  await use(page, 'advance', way);
  await throughEvening(page, choice, way);
}

export async function throughEvening(page: Page, choice: 'home' | 'beisl', way: Way = 'click') {
  await expect(page.getByRole('dialog', { name: 'Feierabend: Beisl oder heim' })).toBeVisible();
  if (choice === 'home') {
    await use(page, 'evening-home', way);
    if (await key(page, 'evening-home-anyway').isVisible()) await use(page, 'evening-home-anyway', way);
    await expect(page.getByTestId('home-evening')).toBeVisible();
  } else {
    await use(page, 'evening-beisl', way);
    // The opening may have more than one node: always the first answer.
    const dialog = page.getByTestId('beisl-dialog');
    await expect(dialog).toBeVisible();
    for (let n = 0; n < 10 && (await dialog.isVisible()); n++) {
      await page.keyboard.press('1');
      await page.waitForTimeout(50);
    }
    await expect(dialog).toHaveCount(0);
    await use(page, 'beisl-home', way);
    await use(page, 'beisl-home', way);
    await expect(page.getByTestId('mat-end')).toBeVisible();
  }
  await use(page, 'next-morning', way);
}
