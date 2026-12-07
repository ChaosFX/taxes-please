import type { ChimeName } from '../audio';
import * as core from '../core';
import type { BeerMat, Content, DialogView, EffectsLevel, Figure, GameState, Mood } from '../core';
import { h } from './dom';
import type { Rect } from './stage';
import { storyEvent } from './story';
import { t, type UiKey } from './text';

/*
 * The evening after work (SPEC 4.5a, 7.11): the evening card, the evening at
 * home, the room of the Beisl with its dialog, and the beer mat. Only data
 * decides: figures, seats, hours and every text come from the content through
 * `core`. Fixed in the code are only the places of the five seats, of the coat
 * rack and of the areas of the stage (prototype `auftraege/10-prototyp-beisl.html`).
 */

// ---------- Layout of the stage (1440 × 810, prototype) ----------

/** Figure buttons (130 × 190) at their seat, in room coordinates (the room starts at y 92). */
export const SEATS: Record<core.Seat, { x: number; y: number }> = {
  schank: { x: 350, y: 150 },
  stammtisch1: { x: 700, y: 176 },
  stammtisch2: { x: 850, y: 176 },
  stammtisch3: { x: 990, y: 176 },
  ecktisch: { x: 1180, y: 188 },
};
/** Coat rack in room coordinates; Daniel's coat on the first peg, the hats on the others. */
export const COAT_RACK: Rect = { x: 40, y: 40, w: 190, h: 400 };
const PEGS = [20, 62, 104, 150];
/** Where a hat sits relative to its peg, by its shape. */
const HAT_OFFSET: Record<NonNullable<Figure['hat']>['shape'], { x: number; y: number }> = {
  kappe: { x: -16, y: 18 },
  hut: { x: -22, y: 12 },
  schirm: { x: 6, y: 40 },
};

const MOOD_KEY: Record<Mood, UiKey> = { neutral: 'beisl.moodNeutral', freundlich: 'beisl.moodFreundlich', verschlossen: 'beisl.moodVerschlossen' };
const TRUST_KEY: UiKey[] = ['beisl.trust0', 'beisl.trust1', 'beisl.trust2', 'beisl.trust3'];
const SEAT_LABEL: [UiKey, { x: number; y: number }][] = [
  ['beisl.seatSchank', { x: 315, y: 456 }],
  ['beisl.seatStammtisch', { x: 730, y: 430 }],
  ['beisl.seatEcktisch', { x: 1145, y: 420 }],
];

/** How long a line stays in the ticker (ms). */
const TICKER_MS = 5200;

// ---------- Small parts ----------

/** Text with stage directions between asterisks, set in italics (SPEC 3). */
export function directed(text: string): (HTMLElement | string)[] {
  return text.split('*').map((part, i) => (i % 2 ? h('em', {}, part) : part)).filter((p) => p !== '');
}

const svgNs = 'http://www.w3.org/2000/svg';
function svg(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(svgNs, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** Tally of the Achterl: upright strokes, the fifth across (SPEC 7.11). */
function tally(count: number): SVGElement {
  const out = svg('svg', { class: 'mat-tally', viewBox: '0 0 110 30', 'aria-hidden': 'true' });
  for (let i = 0; i < count; i++) {
    const d = i % 5 === 4 ? `M${2 + Math.floor(i / 5) * 70} 24 L${60 + Math.floor(i / 5) * 70} 6` : `M${8 + (i % 5) * 13 + Math.floor(i / 5) * 70} 4 L${6 + (i % 5) * 13 + Math.floor(i / 5) * 70} 27`;
    out.append(svg('path', { d }));
  }
  return out;
}

/** The beer mat: imprint, tally, words, with `big` the note of the evening (SPEC 3, 7.9, 7.11). */
export function beerMatFace(mat: BeerMat, big: boolean): HTMLElement[] {
  return [
    h('span', { class: 'mat-title' }, t('beisl.matTitle')),
    tally(mat.drunk) as unknown as HTMLElement,
    h('span', { class: 'mat-words hand' }, mat.words.map((w) => h('span', { class: 'mat-word' }, w))),
    big && mat.note ? h('span', { class: 'mat-note hand' }, mat.note, mat.noteFrom ? h('span', { class: 'mat-from' }, mat.noteFrom) : null) : null,
  ].filter((x): x is HTMLElement => x !== null);
}

const matLabel = (mat: BeerMat) => t('aria.bierdeckel', { count: mat.drunk, words: mat.words.join(', ') });

/**
 * The beer mat at the edge of the pad the morning after (SPEC 7.9): a small
 * round card, tucked in askew, zoom like the home card.
 */
export function deskMat(rect: Rect, mat: BeerMat, zoom: (el: HTMLElement) => void): HTMLElement {
  const el = h(
    'div',
    {
      class: 'beer-mat desk-mat',
      style: `left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px`,
      role: 'button',
      tabindex: 0,
      'data-key': 'home-card',
      'data-testid': 'desk-mat',
      'aria-label': matLabel(mat),
    },
    beerMatFace(mat, true),
  );
  el.addEventListener('click', () => zoom(el));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      zoom(el);
    }
  });
  return el;
}

// ---------- Evening card and evening at home ----------

export interface EveningCardEnv {
  content: Content;
  state: GameState;
  /** `missWarning` is asked (after a first „heim“). */
  warning: boolean;
  choose(choice: 'beisl' | 'home'): void;
  warn(on: boolean): void;
}

/** The evening card (SPEC 4.5a, 7.11): an index card over the dark, Escape does not close it. */
export function eveningCardOverlay(env: EveningCardEnv): HTMLElement {
  const { content, state } = env;
  const evening = core.eveningOf(content, state.day)!;
  const beisl = core.beislOf(content, state.day);
  const arrival = core.arrivalSlot(content, state);
  const can = core.canGoToBeisl(content, state);
  const time = arrival !== null && beisl ? beisl.slots[arrival]! : null;
  const ask = env.warning && !!evening.missWarning && can;
  return h(
    'div',
    { class: 'desk-event event-overlay evening-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('aria.eveningCard'), 'data-evening-card': state.day },
    h(
      'section',
      { class: 'event-card evening-card' },
      h('h2', { class: 'evening-heading' }, t('evening.heading')),
      h('p', { class: 'event-text' }, evening.card),
      h('p', { class: 'evening-arrival', 'data-testid': 'evening-arrival' }, time ? t('evening.arrival', { time }) : t('evening.tooLate')),
      ask ? h('p', { class: 'evening-warning', 'data-testid': 'miss-warning' }, evening.missWarning!) : null,
      h(
        'div',
        { class: 'evening-choices' },
        ask
          ? [
              h('button', { class: 'lasche', 'data-key': 'evening-home-anyway', onclick: () => env.choose('home') }, t('evening.homeAnyway')),
              h('button', { class: 'lasche', 'data-key': 'evening-back', onclick: () => env.choose('beisl') }, t('evening.back')),
            ]
          : [
              can ? h('button', { class: 'lasche', 'data-key': 'evening-beisl', onclick: () => env.choose('beisl') }, t('evening.toBeisl')) : null,
              h(
                'button',
                { class: 'lasche', 'data-key': 'evening-home', onclick: () => (evening.missWarning && can ? env.warn(true) : env.choose('home')) },
                t('evening.goHome'),
              ),
            ],
      ),
    ),
  );
}

/** The evening at home (SPEC 4.5a, 7.11): a story screen in the lamp light, then the note under the door. */
export function homeEveningView(content: Content, state: GameState, next: () => void): HTMLElement {
  const evening = core.eveningOf(content, state.day);
  const note = evening?.home.note;
  return h(
    'main',
    { class: 'screen prologue home-evening sheet', 'data-testid': 'home-evening' },
    h('section', { class: 'prologue-page' }, h('h1', {}, t('evening.homeHeading')), h('p', {}, evening?.home.text ?? '')),
    note ? storyEvent(note) : null,
    h('div', { class: 'buttons' }, h('button', { class: 'reiter step', 'data-key': 'next-morning', onclick: next }, t('evening.nextMorning'))),
  );
}

/** The beer mat at the end of the evening (SPEC 7.11): big in the middle over the dark. */
export function matEndView(content: Content, state: GameState, next: () => void): HTMLElement {
  const mat = core.beerMat(content, state, state.day);
  const r = core.replayEvening(content, state);
  const beisl = core.beislOf(content, state.day);
  const ev = core.eveningOf(content, state.day)?.beisl;
  const line = r?.left && beisl ? t('beisl.leftEarly', { time: beisl.slots[r.slot] ?? beisl.close }) : (ev?.closeText ?? '');
  return h(
    'main',
    { class: 'screen mat-end', 'data-testid': 'mat-end' },
    h(
      'div',
      { class: 'mat-end-inner' },
      mat ? h('div', { class: 'beer-mat big-mat', role: 'img', 'aria-label': matLabel(mat), 'data-testid': 'big-mat' }, beerMatFace(mat, true)) : null,
      h(
        'div',
        { class: 'mat-end-text' },
        h('h1', {}, t('beisl.matHeading')),
        h('p', { 'data-testid': 'mat-line' }, line),
        h('button', { class: 'reiter step', 'data-key': 'next-morning', onclick: next }, t('evening.nextMorning')),
      ),
    ),
  );
}

// ---------- The room ----------

export interface BeislHost {
  content: Content;
  state(): GameState | null;
  /** New state: saved and rendered. */
  update(next: GameState): void;
  render(): void;
  effects(): EffectsLevel;
  chime(name: ChimeName): void;
  /** Sets the element to focus after the next render. */
  focus(key: string): void;
}

/** What the screen shows besides the game state: not saved (SPEC 9: a reload shows the room). */
interface BeislUi {
  /** Figure whose talk waits for the answer to the offer of the fifth Achterl. */
  offer: string | null;
  /** The last reply of a talk just ended, with `ui.beisl.endTalk`. */
  ended: DialogView | null;
  /** „Heimgehen“ was clicked once. */
  armed: boolean;
  /** Trust shown per figure on the slate, so a change is drawn or wiped. */
  trustShown: Record<string, number>;
  /** Hunches already in the hand, so a new one flies there. */
  hunchesShown: string[] | null;
  /** Hunches to fly after the next render. */
  flying: string[];
  /** Hats shown at the coat rack, so they fade in and out. */
  hatsShown: string[] | null;
  /** Day the screen belongs to. */
  day: number | null;
}

/**
 * The room of the Beisl (SPEC 7.11): its own stage, scaled like the desk. Holds
 * the ticker (a live region kept across renders) and what is shown but not saved.
 */
export class BeislScreen {
  /** The ticker below the bar: a polite live region (SPEC 7.11). */
  readonly ticker: HTMLElement;
  private ui: BeislUi = this.fresh(null);
  private tickerTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly host: BeislHost) {
    this.ticker = h('div', { class: 'beisl-ticker', role: 'status', 'aria-live': 'polite', 'data-testid': 'beisl-ticker' });
  }

  private fresh(day: number | null): BeislUi {
    return { offer: null, ended: null, armed: false, trustShown: {}, hunchesShown: null, flying: [], hatsShown: null, day };
  }

  /** A dialog is open (talk, last reply, or offer). */
  dialogOpen(s: GameState): boolean {
    return !!(this.ui.offer || this.ui.ended || core.replayEvening(this.host.content, s)?.dialog);
  }

  /** A line in the ticker with the time of the slot. */
  say(time: string | null, text: string): void {
    this.sayLines([{ time, text }]);
  }

  /** Lines in the ticker, each with its time. */
  private sayLines(lines: { time: string | null; text: string }[]): void {
    const el = this.ticker;
    el.replaceChildren();
    el.classList.remove('show');
    if (!lines.length) return;
    requestAnimationFrame(() => {
      el.replaceChildren(...lines.map(({ time, text }) => h('span', { class: 'ticker-line' }, time ? h('time', {}, time) : null, h('span', {}, text))));
      el.classList.add('show');
    });
    clearTimeout(this.tickerTimer);
    this.tickerTimer = setTimeout(() => el.classList.remove('show'), TICKER_MS);
  }

  // ---------- Actions ----------

  /** Applies a step; says what follows from it (slot, hunch) and moves to the mat when the evening is over. */
  private act(next: GameState): void {
    const content = this.host.content;
    const before = this.host.state();
    if (!before || next === before) return;
    const a = core.replayEvening(content, before);
    const b = core.replayEvening(content, next);
    const beisl = core.beislOf(content, next.day);
    if (a && b && beisl) {
      if (b.drunk > a.drunk || (b.fifth && !a.fifth)) this.host.chime('glass');
      const fresh = b.hunches.filter((id) => !a.hunches.includes(id));
      for (const id of fresh) this.say(null, t('beisl.newHunch', { text: core.hunchOf(content, id)?.text ?? '' }));
      this.ui.flying.push(...fresh);
      // A talk just ended with a reply: it stays until „Gespräch beenden“.
      if (a.dialog && !a.dialog.ended && !b.dialog && b.lastEnd) this.ui.ended = b.lastEnd;
      if (b.slot > a.slot && !fresh.length) {
        const lines: { time: string | null; text: string }[] = [];
        if (b.uses[a.slot]?.kind === 'newspaper') lines.push({ time: beisl.slots[a.slot]!, text: beisl.newspaper });
        const tick = b.slot < beisl.slots.length ? core.tickerAt(content, next.day, b.slot) : null;
        if (tick) lines.push({ time: beisl.slots[b.slot]!, text: tick });
        if (lines.length) this.sayLines(lines);
      }
    }
    this.ui.armed = false;
    // Focus: the first answer while a dialog is open, else the first tab (SPEC 7.11).
    const settled = this.ui.ended ? next : core.settleEvening(content, next);
    this.host.focus(settled.phase === 'mat' ? 'next-morning' : this.ui.ended || this.ui.offer || b?.dialog ? 'beisl-answer-0' : 'beisl-newspaper');
    this.host.update(settled);
  }

  private answer(index: number): void {
    const s = this.host.state();
    if (!s) return;
    this.act(core.answerDialog(this.host.content, s, index));
  }

  /** Closes the last reply of a talk, or an opening without answers. */
  private endTalk(): void {
    const s = this.host.state();
    if (!s) return;
    if (this.ui.ended) {
      this.ui.ended = null;
      const settled = core.settleEvening(this.host.content, s);
      this.host.focus(settled.phase === 'mat' ? 'next-morning' : 'beisl-newspaper');
      this.host.update(settled);
      return;
    }
    const r = core.replayEvening(this.host.content, s);
    if (r?.dialog?.ended) {
      this.act(r.dialog.talk === null ? core.closeOpening(this.host.content, s) : core.escapeTalk(this.host.content, s));
    }
  }

  private escape(): void {
    const s = this.host.state();
    if (!s) return;
    if (this.ui.offer) return this.fifth(false);
    if (this.ui.ended) return this.endTalk();
    const r = core.replayEvening(this.host.content, s);
    if (!r?.dialog) return;
    if (r.dialog.ended) return this.endTalk();
    // The opening cannot be escaped.
    if (r.dialog.talk === null) return;
    this.act(core.escapeTalk(this.host.content, s));
  }

  private fifth(accept: boolean): void {
    const s = this.host.state();
    const figure = this.ui.offer;
    if (!s || !figure) return;
    this.ui.offer = null;
    const next = core.answerFifth(this.host.content, s, accept, figure);
    if (!accept) this.say(this.slotTime(s), t('beisl.noGlass'));
    if (next === s) {
      this.host.focus(`figure-${figure}`);
      this.host.render();
    } else this.act(next);
  }

  private clickFigure(figure: string): void {
    const s = this.host.state();
    if (!s || this.dialogOpen(s)) return;
    const content = this.host.content;
    const click = core.clickFigure(content, s, figure);
    this.ui.armed = false;
    switch (click.kind) {
      case 'talk':
        this.act(core.beginTalk(content, s, figure));
        return;
      case 'offer':
        this.ui.offer = figure;
        this.host.focus('beisl-answer-0');
        this.host.render();
        return;
      case 'noGlass':
        this.say(this.slotTime(s), t('beisl.noGlass'));
        this.host.render();
        return;
      case 'busy':
        this.say(this.slotTime(s), click.text ?? t('beisl.notNow'));
        this.host.render();
    }
  }

  private newspaper(): void {
    const s = this.host.state();
    if (!s || this.dialogOpen(s)) return;
    this.act(core.readNewspaper(this.host.content, s));
  }

  private goHome(): void {
    const s = this.host.state();
    if (!s || this.dialogOpen(s)) return;
    if (!this.ui.armed) {
      this.ui.armed = true;
      this.host.focus('beisl-home');
      this.host.render();
      return;
    }
    this.act(core.leaveBeisl(this.host.content, s));
  }

  private slotTime(s: GameState): string | null {
    const r = core.replayEvening(this.host.content, s);
    const beisl = core.beislOf(this.host.content, s.day);
    return r && beisl ? (beisl.slots[Math.min(r.slot, beisl.slots.length - 1)] ?? null) : null;
  }

  /** Keys of the room (SPEC 7.11): digits 1–4 answer, Escape ends a talk. True if the key was used. */
  key(e: KeyboardEvent): boolean {
    const s = this.host.state();
    if (!s || !this.dialogOpen(s) || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === 'Escape') {
      this.escape();
      return true;
    }
    if (!/^[1-4]$/.test(e.key) || e.repeat) return false;
    const n = Number(e.key) - 1;
    const view = this.dialogView(s);
    if (!view) return false;
    if (view.kind === 'end') {
      if (n === 0) this.endTalk();
      return true;
    }
    const a = view.answers[n];
    if (a) a.choose();
    return true;
  }

  // ---------- Rendering ----------

  /** The room of the current evening; a reload starts with nothing transient. */
  view(s: GameState): HTMLElement {
    const content = this.host.content;
    if (this.ui.day !== s.day) this.ui = this.fresh(s.day);
    const r = core.replayEvening(content, s);
    const beisl = core.beislOf(content, s.day);
    const ev = core.eveningOf(content, s.day)?.beisl;
    const room = core.roomAt(content, s);
    if (!r || !beisl || !ev || !room) return h('main', { class: 'screen beisl' });
    const dialog = this.dialogElement(s, r);
    const stage = h(
      'div',
      { class: `stage beisl-stage${dialog ? ' talking' : ''}`, 'data-testid': 'beisl-stage', 'data-slot': beisl.slots[Math.min(r.slot, beisl.slots.length - 1)] },
      h('div', { class: 'beisl-scene', inert: dialog ? true : null }, this.bar(s, r, beisl), this.roomView(ev, room), this.floor(s, r)),
      this.ticker,
      dialog,
    );
    return h('main', { class: 'screen desk beisl', 'aria-label': t('aria.beisl') }, stage);
  }

  private bar(s: GameState, r: core.EveningReplay, beisl: core.Beisl): HTMLElement {
    const now = Math.min(r.slot, beisl.slots.length - 1);
    const groups: { label: string | null; slots: number[] }[] = [];
    beisl.slots.forEach((time, i) => {
      const phase = [...(beisl.phases ?? [])].reverse().find((p) => core.quartersOf(p.from) <= core.quartersOf(time));
      const label = phase?.label ?? null;
      const last = groups.at(-1);
      if (last && last.label === label) last.slots.push(i);
      else groups.push({ label, slots: [i] });
    });
    const slot = (i: number) => {
      const use = r.uses[i];
      const time = beisl.slots[i]!;
      const state =
        use?.kind === 'work'
          ? t('beisl.slotWork')
          : use?.kind === 'newspaper'
            ? t('beisl.slotNewspaper')
            : use?.kind === 'talk'
              ? t('beisl.slotTalk', { initials: core.figureOf(this.host.content, use.figure)?.initials ?? '' })
              : '';
      const current = i === r.slot && !r.over;
      const cls = use?.kind === 'work' ? 'off' : use ? 'used' : current ? 'now' : '';
      return h(
        'li',
        { class: `beisl-slot ${cls}`, 'data-time': time, 'aria-current': current ? 'time' : null, 'aria-label': state ? t('aria.slot', { time, state }) : null },
        h('b', {}, time),
        h('i', {}, state),
      );
    };
    const max = beisl.glasses + (beisl.fifth ? 1 : 0);
    const glass = (i: number) => {
      const have = i < beisl.glasses || r.fifth;
      const full = have && i >= r.drunk;
      const offer = i >= beisl.glasses && !r.fifth;
      const g = svg('svg', { class: `glass${full ? ' full' : ''}${offer ? ' offer' : ''}`, viewBox: '0 0 26 40', 'aria-hidden': 'true' });
      g.append(svg('path', { class: 'glass-bowl', d: 'M4 2 L22 2 L19 30 L7 30Z' }), svg('path', { class: 'glass-foot', d: 'M13 30 V37 M7 38 H19' }));
      return offer ? h('span', { class: 'glass-offer', role: 'img', 'aria-label': t('aria.glassOffer') }, g as unknown as HTMLElement) : (g as unknown as HTMLElement);
    };
    return h(
      'header',
      { class: 'beisl-bar' },
      h('div', { class: 'beisl-day' }, h('b', {}, t('intro.day', { day: s.day })), h('span', {}, t('beisl.slotsLabel'))),
      h(
        'div',
        { class: 'beisl-slots', role: 'group', 'aria-label': t('aria.beislSlots', { time: beisl.slots[now]! }), 'data-testid': 'beisl-slots' },
        groups.map((g) => h('div', { class: 'beisl-phase' }, h('span', { class: 'phase-label' }, g.label ?? ''), h('ol', {}, g.slots.map(slot)))),
      ),
      h(
        'div',
        { class: 'beisl-glasses', 'data-testid': 'beisl-glasses', 'data-drunk': r.drunk },
        h('span', { class: 'glasses-had', role: 'img', 'aria-label': t('aria.glasses', { drunk: r.drunk, max: beisl.glasses + (r.fifth ? 1 : 0) }) }, Array.from({ length: Math.min(max, beisl.glasses + (r.fifth ? 1 : 0)) }, (_, i) => glass(i))),
        max > beisl.glasses && !r.fifth ? glass(beisl.glasses) : null,
      ),
    );
  }

  private roomView(ev: core.BeislEvening, room: NonNullable<ReturnType<typeof core.roomAt>>): HTMLElement {
    const content = this.host.content;
    const withHat = (content.figures ?? []).filter((f) => f.hat);
    const hanging = room.hats.map((f) => f.id);
    const before = this.ui.hatsShown;
    this.ui.hatsShown = hanging;
    const fade = this.host.effects() !== 'aus' && before !== null;
    const hats = withHat.map((f, i) => {
      const peg = PEGS[i + 1] ?? PEGS[PEGS.length - 1]! + (i + 2 - PEGS.length) * 20;
      const off = HAT_OFFSET[f.hat!.shape];
      const on = hanging.includes(f.id);
      const was = before?.includes(f.id) ?? on;
      const el = h(
        'span',
        {
          class: `hat hat-${f.hat!.shape}${(fade ? was : on) ? '' : ' gone'}`,
          style: `left:${peg + off.x}px;top:${off.y}px`,
          'data-hat': f.id,
          title: on ? f.hat!.label : null,
          role: on ? 'img' : null,
          'aria-label': on ? t('aria.hat', { label: f.hat!.label }) : null,
          'aria-hidden': on ? null : 'true',
        },
        hatShape(f.hat!.shape, f.color),
      );
      if (fade && was !== on) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.toggle('gone', !on)));
      return el;
    });
    const figures = room.figures.map(({ figure, seat, free, done: talked }) => {
      const p = SEATS[seat];
      // „schon gesprochen“ only while no other talk with the figure is free.
      const done = talked && !free;
      return h(
        'button',
        {
          class: `beisl-figure${free ? '' : ' dim'}${done ? ' done' : ''}`,
          style: `left:${p.x}px;top:${p.y}px`,
          'data-key': `figure-${figure.id}`,
          'data-figure': figure.id,
          'aria-label': done ? t('aria.figureDone', { name: figure.name }) : t('aria.figure', { name: figure.name }),
          onclick: () => this.clickFigure(figure.id),
        },
        h('span', { class: 'fig-head', style: `background:${figure.color}`, 'aria-hidden': 'true' }, figure.initials),
        h('span', { class: 'fig-body', style: `background:${figure.color}55`, 'aria-hidden': 'true' }),
        h('span', { class: 'fig-name', 'aria-hidden': 'true' }, figure.short),
      );
    });
    return h(
      'section',
      { class: 'beisl-room', 'data-testid': 'beisl-room' },
      h('div', { class: 'room-glow g1', 'aria-hidden': 'true' }),
      h('div', { class: 'room-glow g2', 'aria-hidden': 'true' }),
      h('div', { class: 'room-glow g3', 'aria-hidden': 'true' }),
      [420, 830, 1240].map((x) => h('div', { class: 'room-lamp', style: `left:${x}px`, 'aria-hidden': 'true' })),
      h('div', { class: 'room-window', 'aria-hidden': 'true' }),
      h('div', { class: 'chalkboard hand', 'data-testid': 'chalkboard' }, ev.board),
      h(
        'div',
        { class: 'coat-rack', style: `left:${COAT_RACK.x}px;top:${COAT_RACK.y}px;width:${COAT_RACK.w}px;height:${COAT_RACK.h}px`, role: 'group', 'aria-label': t('beisl.garderobe'), 'data-testid': 'coat-rack' },
        h('span', { class: 'coat-label', 'aria-hidden': 'true' }, t('beisl.garderobe')),
        h('span', { class: 'rack-bar', 'aria-hidden': 'true' }),
        PEGS.map((x) => h('span', { class: 'peg', style: `left:${x + 16}px`, 'aria-hidden': 'true' })),
        h('span', { class: 'coat', style: `left:${PEGS[0]}px`, 'aria-hidden': 'true' }),
        hats,
      ),
      h('div', { class: 'bar-counter', 'aria-hidden': 'true' }, h('span', { class: 'tap', style: 'left:60px' }), h('span', { class: 'tap', style: 'left:90px' })),
      h('div', { class: 'regulars-table', 'aria-hidden': 'true' }),
      h('div', { class: 'corner-table', 'aria-hidden': 'true' }),
      SEAT_LABEL.map(([key, p]) => h('span', { class: 'seat-label', style: `left:${p.x}px;top:${p.y}px` }, t(key))),
      h('div', { class: 'beisl-figures' }, figures),
    );
  }

  private floor(s: GameState, r: core.EveningReplay): HTMLElement {
    const content = this.host.content;
    const mat = core.beerMat(content, s, s.day)!;
    const hunches = r.standing.hunches;
    if (this.ui.hunchesShown === null) this.ui.hunchesShown = hunches.filter((id) => !this.ui.flying.includes(id));
    const inHand = hunches.filter((id) => this.ui.hunchesShown!.includes(id));
    const blocked = r.over || !!r.dialog || !!this.ui.ended || !!this.ui.offer;
    return h(
      'div',
      { class: 'beisl-floor' },
      h('div', { class: 'beer-mat small-mat', role: 'img', 'aria-label': matLabel(mat), 'data-testid': 'beisl-mat' }, beerMatFace(mat, false)),
      h(
        'div',
        { class: 'beisl-acts' },
        h('button', { class: 'lasche', 'data-key': 'beisl-newspaper', disabled: blocked, onclick: () => this.newspaper() }, t('beisl.newspaper')),
        h(
          'button',
          { class: `lasche${this.ui.armed ? ' warn' : ''}`, 'data-key': 'beisl-home', disabled: blocked, onclick: () => this.goHome() },
          this.ui.armed ? t('beisl.goHomeConfirm') : t('beisl.goHome'),
        ),
      ),
      h(
        'section',
        { class: 'beisl-hand', 'aria-labelledby': 'beisl-hand-heading', 'data-testid': 'beisl-hand' },
        h('h2', { id: 'beisl-hand-heading' }, t('beisl.hand'), h('small', {}, t('beisl.handNote'))),
        inHand.length ? inHand.map((id) => hunchCard(content, id)) : h('p', { class: 'hand-empty' }, t('beisl.handEmpty')),
      ),
    );
  }

  /** What the dialog shows now: a talk, its last reply, or the offer of the fifth Achterl. */
  private dialogView(s: GameState):
    | { kind: 'talk' | 'end' | 'offer'; figure: string; pre: string | null; text: string | null; mood: Mood; answers: { tone?: string; text: string; choose(): void }[] }
    | null {
    const content = this.host.content;
    if (this.ui.offer) {
      const fifth = core.beislOf(content, s.day)?.fifth;
      if (!fifth) return null;
      return {
        kind: 'offer',
        figure: fifth.from,
        pre: null,
        text: fifth.text,
        mood: 'freundlich',
        answers: [
          { ...fifth.accept, choose: () => this.fifth(true) },
          { ...fifth.decline, choose: () => this.fifth(false) },
        ],
      };
    }
    const d = this.ui.ended ?? core.replayEvening(content, s)?.dialog ?? null;
    if (!d) return null;
    if (d.ended) return { kind: 'end', figure: d.figure, pre: d.pre, text: d.text, mood: d.mood, answers: [] };
    return { kind: 'talk', figure: d.figure, pre: d.pre, text: d.text, mood: d.mood, answers: d.answers.map((a) => ({ tone: a.tone, text: a.text, choose: () => this.answer(a.index) })) };
  }

  private dialogElement(s: GameState, r: core.EveningReplay): HTMLElement | null {
    const content = this.host.content;
    const view = this.dialogView(s);
    if (!view) return null;
    const figure = core.figureOf(content, view.figure);
    if (!figure) return null;
    const trust = r.standing.trust[figure.id] ?? figure.trust;
    const shown = this.ui.trustShown[figure.id] ?? trust;
    this.ui.trustShown[figure.id] = trust;
    if (shown !== trust) this.host.chime(trust > shown ? 'chalk' : 'wipe');
    const mood = t(MOOD_KEY[view.mood]);
    const stage = t(TRUST_KEY[core.trustStage(trust)]!);
    const tones = content.texts.tones ?? {};
    const answers =
      view.kind === 'end'
        ? [h('button', { class: 'beisl-answer', 'data-key': 'beisl-answer-0', onclick: () => this.endTalk() }, h('kbd', {}, '1'), h('span', { class: 'answer-text' }, t('beisl.endTalk')))]
        : view.answers.map((a, i) => {
            const tone = a.tone ? (tones[a.tone] ?? a.tone) : '';
            return h(
              'button',
              // Without a tone word (the opening) the button is named by its digit and text.
              { class: 'beisl-answer', 'data-key': `beisl-answer-${i}`, 'aria-label': tone ? t('aria.answer', { n: i + 1, tone, text: a.text }) : null, onclick: a.choose },
              h('kbd', { 'aria-hidden': tone ? 'true' : null }, String(i + 1)),
              tone ? h('span', { class: 'answer-tone', 'aria-hidden': 'true' }, tone) : null,
              h('span', { class: 'answer-text', 'aria-hidden': tone ? 'true' : null }, a.text),
            );
          });
    return h(
      'section',
      {
        class: 'beisl-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('aria.beislDialog', { name: figure.name }),
        'data-testid': 'beisl-dialog',
        'data-figure': figure.id,
        'data-kind': view.kind,
      },
      h(
        'div',
        { class: 'portrait', role: 'img', 'aria-label': t('aria.portrait', { name: figure.name, mood }), 'data-mood': view.mood },
        h('b', { style: `background:${figure.color}`, 'aria-hidden': 'true' }, figure.initials),
        h('span', { 'aria-hidden': 'true' }, t('beisl.portraitPlaceholder')),
        h('span', { class: 'portrait-mood', 'aria-hidden': 'true' }, mood),
      ),
      h(
        'div',
        { class: 'dialog-main' },
        h(
          'div',
          { class: 'dialog-head' },
          h('h2', {}, figure.name),
          h('small', {}, figure.role),
          h(
            'div',
            { class: 'slate', role: 'img', 'aria-label': t('aria.trust', { value: formatHalf(trust), stage }), 'data-trust': trust, 'data-testid': 'slate' },
            this.strokes(trust, shown),
            h('span', { 'aria-hidden': 'true' }, stage),
          ),
        ),
        h(
          'div',
          { class: 'dialog-text', 'data-testid': 'dialog-text' },
          view.pre ? h('p', { class: 'reply', 'data-excerpt': '' }, directed(view.pre)) : null,
          view.text ? h('p', { 'data-excerpt': '' }, directed(view.text)) : null,
        ),
        h('div', { class: 'dialog-answers' }, answers),
      ),
    );
  }

  /** Chalk strokes on the slate: a stroke per level of trust, half a stroke per half level; drawn or wiped (SPEC 7.11). */
  private strokes(value: number, prev: number): HTMLElement {
    const units = Math.round(value * 2);
    const was = Math.round(prev * 2);
    const animate = this.host.effects() !== 'aus';
    const out = svg('svg', { viewBox: '0 0 96 36', 'aria-hidden': 'true' });
    for (let k = 0; k < 6; k++) {
      const on = k < units;
      const had = k < was;
      if (!on && !(had && animate)) continue;
      const x = 14 + Math.floor(k / 2) * 30 + (k % 2) * 2;
      const yb = 32 - (k % 2) * 14;
      const cls = animate && on && !had ? 'stroke draw' : animate && !on && had ? 'stroke wipe' : 'stroke';
      const p = svg('path', { class: cls, d: `M${x} ${yb} L${x + 2} ${yb - 14}` });
      if (cls === 'stroke draw') p.setAttribute('style', `animation-delay:${(k - was) * 0.18}s`);
      out.append(p);
    }
    return out as unknown as HTMLElement;
  }

  /** After the render: new hunches fly from the dialog into the hand (SPEC 7.11); with effects „aus“ they just lie there. */
  afterRender(stage: HTMLElement): void {
    const s = this.host.state();
    const flying = this.ui.flying.splice(0);
    if (!s || !flying.length) return;
    const land = () => {
      this.ui.hunchesShown = [...(this.ui.hunchesShown ?? []), ...flying];
      const hand = stage.querySelector('.beisl-hand');
      if (!hand) return;
      hand.querySelector('.hand-empty')?.remove();
      for (const id of flying) hand.append(hunchCard(this.host.content, id));
    };
    if (this.host.effects() === 'aus') return land();
    flying.forEach((id) => {
      const card = hunchCard(this.host.content, id);
      card.classList.add('flying');
      card.setAttribute('aria-hidden', 'true');
      stage.append(card);
      requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('landed')));
      setTimeout(() => card.remove(), this.host.effects() === 'voll' ? 950 : 300);
    });
    setTimeout(land, this.host.effects() === 'voll' ? 950 : 300);
  }
}

/** Trust in half steps, with a decimal comma (0,5). */
const formatHalf = (v: number) => new Intl.NumberFormat('de-AT', { maximumFractionDigits: 1 }).format(v);

/** A hunch card: the short name of its figure as the head, its text below (SPEC 7.6, 7.11). */
function hunchCard(content: Content, id: string): HTMLElement {
  const hunch = core.hunchOf(content, id);
  const from = hunch ? core.figureOf(content, hunch.from) : undefined;
  return h('div', { class: 'hunch-card', 'data-hunch': id }, h('b', {}, from?.short ?? ''), hunch?.text ?? '');
}

/** The shape of a hat at the coat rack (drawn, no text). */
function hatShape(shape: NonNullable<Figure['hat']>['shape'], color: string): HTMLElement {
  const make = (w: number, hgt: number, parts: [string, Record<string, string | number>][]) => {
    const out = svg('svg', { width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}`, 'aria-hidden': 'true' });
    for (const [tag, attrs] of parts) out.append(svg(tag, attrs));
    return out as unknown as HTMLElement;
  };
  if (shape === 'kappe') return make(70, 34, [['path', { d: 'M8 26 Q12 6 36 6 Q58 6 60 24 L66 28 Q40 30 8 26Z', fill: '#6f7579', stroke: '#2b2b2b', 'stroke-width': 2 }]]);
  if (shape === 'hut')
    return make(80, 48, [
      ['path', { d: 'M50 18 Q62 0 74 4 Q64 8 56 20Z', fill: '#d8d2c0', stroke: '#555' }],
      ['path', { d: 'M14 30 Q18 10 40 10 Q60 10 62 30Z', fill: color, stroke: '#1d2a14', 'stroke-width': 2 }],
      ['rect', { x: 18, y: 24, width: 42, height: 6, fill: '#7a4a2a' }],
      ['ellipse', { cx: 38, cy: 32, rx: 34, ry: 6, fill: color, stroke: '#1d2a14', 'stroke-width': 2 }],
    ]);
  return make(30, 120, [
    ['path', { d: 'M15 4 L15 104 Q15 116 6 112', stroke: '#3a2a2a', 'stroke-width': 3, fill: 'none' }],
    ['path', { d: 'M15 10 L4 80 L26 80Z', fill: color, stroke: '#3a2a2a' }],
  ]);
}
