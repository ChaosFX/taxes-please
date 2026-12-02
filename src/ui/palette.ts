/*
 * Palette „Wiener Noir“ (SPEC 7, 7.10). The values are those of
 * `auftraege/09-wiener-noir-tokens.json`; a unit test compares them. Room
 * colours have three points, `morgen` (light level 0), `lampe` (1) and `nacht`
 * (2); the room in between is mixed linearly per channel and alpha. Accents
 * never mix. Pure functions only: the stage gets the values from `light.ts`.
 */

export type Stop = 'morgen' | 'lampe' | 'nacht';
export const STOPS: readonly Stop[] = ['morgen', 'lampe', 'nacht'];

/** Colours that follow the light (SPEC 7.10). */
export const ROOM = {
  room: { morgen: '#2a2622', lampe: '#17130f', nacht: '#0c0b0a' },
  wall: { morgen: '#7f8a78', lampe: '#4b5345', nacht: '#262a26' },
  window: { morgen: '#b9c3c6', lampe: '#5f6e7a', nacht: '#1d2733' },
  'wood-1': { morgen: '#4a3626', lampe: '#3b2a1d', nacht: '#241d17' },
  'wood-2': { morgen: '#3a2a1e', lampe: '#2a1e15', nacht: '#17120e' },
  pad: { morgen: '#33473a', lampe: '#2a3b30', nacht: '#1f2a24' },
  'pad-edge': { morgen: '#24332a', lampe: '#1b271f', nacht: '#121914' },
  paper: { morgen: '#ece6d6', lampe: '#efe4c9', nacht: '#e4ddcc' },
  'paper-shade': { morgen: '#d9d1bd', lampe: '#cdbf9f', nacht: '#a9a190' },
  manila: { morgen: '#c9ad74', lampe: '#c4a062', nacht: '#9c8661' },
  ink: { morgen: '#1f1c18', lampe: '#1f1a14', nacht: '#141210' },
  'ink-muted': { morgen: '#514a40', lampe: '#4f463a', nacht: '#3e3a34' },
  'label-wood': { morgen: '#d8c9a9', lampe: '#cdb994', nacht: '#b8a888' },
  'lamp-glow': { morgen: 'rgba(241, 217, 166, 0.06)', lampe: 'rgba(255, 204, 128, 0.30)', nacht: 'rgba(255, 210, 145, 0.34)' },
  'window-light': { morgen: 'rgba(205, 216, 222, 0.22)', lampe: 'rgba(120, 140, 160, 0.10)', nacht: 'rgba(90, 112, 140, 0.16)' },
  vignette: { morgen: 'rgba(12, 10, 8, 0.30)', lampe: 'rgba(6, 5, 4, 0.62)', nacht: 'rgba(0, 0, 0, 0.80)' },
} as const satisfies Record<string, Record<Stop, string>>;
export type RoomToken = keyof typeof ROOM;

/** Colours that stay the same in every light (stamps, pencils, codex, home, focus). */
export const ACCENTS = {
  'stamp-blue': '#2a3f78',
  'stamp-red': '#9b2418',
  'pencil-red': '#b0362a',
  'pencil-grey': '#4a4a4f',
  'ink-blue': '#34508a',
  linen: '#5e1713',
  gilt: '#c9a95a',
  'note-yellow': '#e6d68a',
  focus: '#ffbf47',
  'focus-ring': '#1b3f8f',
} as const;
export type AccentToken = keyof typeof ACCENTS;

/** Shadows take the nearest point (SPEC 7.10). */
export const SHADOWS = {
  'shadow-paper': { morgen: '1px 2px 6px rgba(0, 0, 0, 0.25)', lampe: '4px 6px 10px rgba(0, 0, 0, 0.45)', nacht: '7px 9px 6px rgba(0, 0, 0, 0.65)' },
  'shadow-lifted': { morgen: '4px 10px 22px rgba(0, 0, 0, 0.30)', lampe: '10px 16px 26px rgba(0, 0, 0, 0.50)', nacht: '14px 20px 18px rgba(0, 0, 0, 0.70)' },
} as const satisfies Record<string, Record<Stop, string>>;
export type ShadowToken = keyof typeof SHADOWS;

/** Font families (SPEC 7, Schriften). `ui` only for the settings and loader messages. */
export const FAMILIES = {
  type: '"Courier Prime", "Courier New", Courier, monospace',
  book: '"EB Garamond", Georgia, "Times New Roman", serif',
  press: '"Old Standard TT", Georgia, "Times New Roman", serif',
  hand: 'Caveat, "Segoe Print", cursive',
  ui: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
} as const;

export const SPACING = { 'space-1': '4px', 'space-2': '8px', 'space-3': '12px', 'space-4': '16px', 'space-6': '24px' } as const;
export const RADIUS = { 'radius-none': '0', 'radius-card': '2px', 'radius-round': '50%' } as const;

// ---------- Colours ----------

export type Rgba = readonly [r: number, g: number, b: number, a: number];

/** `#rrggbb` or `rgba(r, g, b, a)` to channels. */
export function parseColor(c: string): Rgba {
  const s = c.trim();
  if (s.startsWith('#')) {
    const hex = s.length === 4 ? s.slice(1).replace(/./g, (x) => x + x) : s.slice(1);
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1];
  }
  const n = s.match(/[\d.]+/g)?.map(Number) ?? [];
  if (n.length < 3) throw new Error(`Farbe nicht lesbar: ${c}`);
  return [n[0]!, n[1]!, n[2]!, n[3] ?? 1];
}

/** Channels as CSS: opaque as `#rrggbb`, else `rgba(…)`. Channels are rounded to whole numbers. */
export function formatColor([r, g, b, a]: Rgba): string {
  const ch = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  if (a >= 1) return `#${[r, g, b].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`;
  return `rgba(${ch(r)}, ${ch(g)}, ${ch(b)}, ${Math.round(a * 1000) / 1000})`;
}

/** Linear mix of two colours per channel and alpha, `f` from 0 (a) to 1 (b); unrounded. */
export function mixRgba(a: Rgba, b: Rgba, f: number): Rgba {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f];
}

const clampLevel = (level: number) => Math.min(2, Math.max(0, Number.isFinite(level) ? level : 0));

/** The two neighbouring points of a level and the share of the upper one: 0 to 1 mixes morgen–lampe, 1 to 2 lampe–nacht. */
export function between(level: number): { lo: Stop; hi: Stop; f: number } {
  const l = clampLevel(level);
  const i = Math.min(1, Math.floor(l));
  return { lo: STOPS[i]!, hi: STOPS[i + 1]!, f: l - i };
}

/** One room colour at a light level, as channels (unrounded, for the contrast test). */
export function roomRgba(token: RoomToken, level: number): Rgba {
  const { lo, hi, f } = between(level);
  return mixRgba(parseColor(ROOM[token][lo]), parseColor(ROOM[token][hi]), f);
}

/** The stop nearest to a level (for shadows). */
export const nearestStop = (level: number): Stop => STOPS[Math.round(clampLevel(level))]!;

/**
 * Every value that depends on the light, as CSS custom properties without
 * `--` (SPEC 7.10): the room colours mixed, the shadows of the nearest stop.
 */
export function lightVars(level: number): Record<RoomToken | ShadowToken, string> {
  const out = {} as Record<RoomToken | ShadowToken, string>;
  for (const k of Object.keys(ROOM) as RoomToken[]) out[k] = formatColor(roomRgba(k, level));
  const near = nearestStop(level);
  for (const k of Object.keys(SHADOWS) as ShadowToken[]) out[k] = SHADOWS[k][near];
  return out;
}

// ---------- Contrast (WCAG 2) ----------

/** Relative luminance of an opaque colour. */
export function luminance([r, g, b]: Rgba): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio of two opaque colours, 1 to 21. */
export function contrast(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
