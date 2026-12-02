import type { EffectsLevel } from '../core';
import type { EventCard, Note } from '../core/game';
import { formatClock } from '../core/metagame';
import type { Metagame } from '../core/types';
import { h } from './dom';
import type { Rect } from './stage';
import { fill, t } from './text';

/*
 * Wall clock, home card, event card and closing time (SPEC 7.9). Only data
 * decides: times, texts and choices come from the content and from core.
 */

const style = (r: Rect) => `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;

/** Angles of the hands for a time in quarter hours since midnight; they only ever turn forward within a day. */
const angles = (quarters: number) => ({ hour: quarters * 7.5, minute: quarters * 90 });

/**
 * The round office clock (SPEC 7.9): white face, black hands, thin metal rim, a
 * red rim from `clock.leave` on. An image for screen readers, not focusable.
 * `from` is the time shown before: with effects „voll“ the hands turn from
 * there, with „reduziert“ they jump with a short fade, with „aus“ they just stand.
 */
export function wallClock(rect: Rect, quarters: number, late: boolean, from: number | null, effects: EffectsLevel): HTMLElement {
  const moved = from !== null && from !== quarters;
  const start = angles(moved && effects === 'voll' ? from : quarters);
  const el = h(
    'div',
    {
      class: `wall-clock${late ? ' late' : ''}${moved && effects === 'reduziert' ? ' clock-fade' : ''}`,
      style: `${style(rect)};--hour:${start.hour}deg;--minute:${start.minute}deg`,
      role: 'img',
      'aria-label': t('aria.clock', { time: formatClock(quarters) }),
      'data-testid': 'wall-clock',
      'data-time': formatClock(quarters),
    },
    h(
      'span',
      { class: 'clock-face', 'aria-hidden': 'true' },
      Array.from({ length: 12 }, (_, i) => h('span', { class: `clock-tick${i % 3 === 0 ? ' major' : ''}`, style: `--tick:${i * 30}deg` })),
      h('span', { class: 'clock-hand hour' }),
      h('span', { class: 'clock-hand minute' }),
      h('span', { class: 'clock-pin' }),
    ),
  );
  if (moved && effects === 'voll') {
    const to = angles(quarters);
    // After the first frame the hands turn to the new time (CSS transition, about 600 ms).
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.classList.add('turning');
        el.style.setProperty('--hour', `${to.hour}deg`);
        el.style.setProperty('--minute', `${to.minute}deg`);
      }),
    );
  }
  return el;
}

/**
 * The home card (SPEC 7.9): the latest note with `keep: "home"`, tucked in at
 * the edge of the pad. Shows the title and the start of the text in a child's
 * hand; the whole note is there for the zoom. It cannot be dragged or pinned.
 */
export function homeCard(rect: Rect, note: Note, zoom: (el: HTMLElement) => void): HTMLElement {
  const title = note.title ?? note.from;
  const el = h(
    'div',
    { class: 'paper home-card', style: style(rect), role: 'button', tabindex: 0, 'data-key': 'home-card', 'aria-label': t('aria.homeCard', { title }) },
    h('h3', { class: 'home-title' }, title),
    h('p', { class: 'home-text hand' }, note.text),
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

export interface EventCardEnv {
  card: EventCard;
  /** Index of the option chosen, or null. */
  chosen: number | null;
  /** After the choice and a short pause, „Weiter“ is there. */
  canContinue: boolean;
  choose(option: number): void;
  next(): void;
}

/**
 * The event card (SPEC 4c, 7.9): a lined index card with the text, the options
 * below as buttons that get a pencil loop. A dialog; Escape does not close it.
 */
export function eventCardOverlay(env: EventCardEnv): HTMLElement {
  const { card, chosen } = env;
  return h(
    'div',
    { class: 'desk-event event-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('aria.eventCard'), 'data-event-card': card.id },
    h(
      'section',
      { class: 'event-card' },
      h('p', { class: 'event-text' }, card.text),
      h(
        'div',
        { class: 'event-options' },
        card.options.map((o, i) =>
          h(
            'button',
            {
              class: 'event-option',
              'data-key': `event-option-${i}`,
              'aria-pressed': chosen === i ? 'true' : 'false',
              disabled: chosen !== null,
              onclick: () => env.choose(i),
            },
            o.text,
          ),
        ),
      ),
      chosen !== null && env.canContinue ? h('button', { class: 'reiter step', 'data-key': 'event-card-continue', onclick: env.next }, t('intro.continue')) : null,
    ),
  );
}

/**
 * The question at closing time (SPEC 4d, 7.9): heading, `closing.text` (or
 * `textOne`) with the time and the number of Akten, and two buttons. A dialog
 * over the darkened desk; Escape does not close it.
 */
export function closingOverlay(closing: Metagame['closing'], quarters: number, count: number, stay: () => void, leave: () => void): HTMLElement {
  const time = formatClock(quarters);
  return h(
    'div',
    { class: 'desk-event closing-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('aria.closing') },
    h(
      'section',
      { class: 'closing-card sheet' },
      h('h2', {}, t('desk.closingHeading')),
      h('p', { 'data-testid': 'closing-text' }, count === 1 ? fill(closing.textOne, { time }) : fill(closing.text, { time, count })),
      h(
        'div',
        { class: 'closing-buttons' },
        h('button', { class: 'choice', 'data-key': 'closing-overtime', onclick: stay }, closing.overtime),
        h('button', { class: 'choice', 'data-key': 'closing-home', onclick: leave }, closing.home),
      ),
    ),
  );
}
