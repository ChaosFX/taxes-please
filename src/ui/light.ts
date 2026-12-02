import type { EffectsLevel } from '../core';
import { lightVars } from './palette';

/*
 * The light of the room (SPEC 7.10): the mixed room colours and shadows as CSS
 * custom properties on the document, so the stage, its overlays and the zoom
 * dialogs share them. `--light` carries the level itself (grain, rain).
 * A change runs about 2 s with effects „voll“, 0.5 s with „reduziert“ and jumps
 * with „aus“. Only the clock changes the level: the caller passes it.
 */

const DURATION: Record<EffectsLevel, number> = { voll: 2000, reduziert: 500, aus: 0 };

export class RoomLight {
  /** Level shown now (during a transition the level in between). */
  private shown: number | null = null;
  private target: number | null = null;
  private frame = 0;
  private listeners: ((level: number) => void)[] = [];

  constructor(private readonly el: HTMLElement = document.documentElement) {}

  /** Called with the level shown, on every step of a transition. */
  onChange(fn: (level: number) => void): void {
    this.listeners.push(fn);
  }

  get level(): number {
    return this.shown ?? 0;
  }

  /** Moves the light to `level`; the first call (loading) and „aus“ jump. */
  set(level: number, effects: EffectsLevel): void {
    if (level === this.target) return;
    this.target = level;
    // The target is visible to tests and to CSS at once; the colours follow.
    this.el.dataset.light = String(Math.round(level * 1000) / 1000);
    cancelAnimationFrame(this.frame);
    const from = this.shown;
    const duration = DURATION[effects];
    if (from === null || duration === 0 || typeof requestAnimationFrame !== 'function') {
      this.apply(level);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      // Ease in and out: the light comes on and fades as a lamp would.
      const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      this.apply(from + (level - from) * e);
      if (p < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  private apply(level: number): void {
    this.shown = level;
    const style = this.el.style;
    for (const [k, v] of Object.entries(lightVars(level))) style.setProperty(`--${k}`, v);
    style.setProperty('--light', String(Math.round(level * 1000) / 1000));
    for (const fn of this.listeners) fn(level);
  }
}
