/**
 * Atmosphere layer (SPEC 7.10, SPEC 8): light over the table in light form,
 * CSS and a 2D canvas, no Three.js. The game works fully without it: on an
 * error only light and rain are missing, the palette of the level stays.
 *
 * The layers lie on the wood and the pad, under every object, label, overlay
 * and focus ring, so they never darken text or the focus (SPEC 7.10,
 * „Lesbarkeit geht vor“). All of them are `aria-hidden` and take no pointer:
 *  1. window light from the left with the soft shadow of a box window's cross,
 *  2. the cone of the banker's lamp on the pad (and the lamp itself, seen from above),
 *  3. vignette towards the edges,
 *  4. film grain, a little stronger at level 2 (it stands still),
 *  5. rain from level 1.5 and only with „voll“: drop shadows running down in the window light.
 */
import { ACCENTS } from '../palette';

export type AtmosphereQuality = 'aus' | 'reduziert' | 'voll';

/** Rain starts at this light level (SPEC 7.10). */
export const RAIN_FROM = 1.5;

const SVG = 'http://www.w3.org/2000/svg';

let layer: HTMLElement | null = null;
let rain: Rain | null = null;
let quality: AtmosphereQuality = 'voll';
let level = 0;

/** Builds the layers once; `attach` puts them on each new stage. */
export function mount(_container: HTMLElement): void {
  if (layer) return;
  layer = document.createElement('div');
  layer.className = 'atmosphere';
  layer.setAttribute('aria-hidden', 'true');
  for (const cls of ['atmo-window', 'atmo-cross', 'atmo-lamp-glow', 'atmo-vignette', 'atmo-grain']) {
    const d = document.createElement('div');
    d.className = cls;
    layer.append(d);
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'atmo-rain';
  layer.insertBefore(canvas, layer.querySelector('.atmo-lamp-glow'));
  layer.append(lamp());
  rain = new Rain(canvas);
  update();
}

/** Puts the layers on the stage, right above the pad: under everything that lies on it. */
export function attach(stage: HTMLElement): void {
  if (!layer) return;
  const pad = stage.querySelector(':scope > .pad');
  if (pad) pad.after(layer);
  else stage.prepend(layer);
}

export function setQuality(q: AtmosphereQuality): void {
  quality = q;
  update();
}

/** The light level shown now (also during a transition). */
export function setLevel(l: number): void {
  level = l;
  update();
}

function update(): void {
  if (!layer) return;
  layer.dataset.quality = quality;
  const raining = quality === 'voll' && level >= RAIN_FROM;
  layer.classList.toggle('raining', raining);
  rain?.run(raining);
}

/** The banker's lamp from above, standing at the back edge: brass foot behind, green glass shade with brass caps in front, the pull chain towards the player. */
function lamp(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'desk-lamp');
  svg.setAttribute('viewBox', '0 0 160 56');
  svg.setAttribute('focusable', 'false');
  const gilt = ACCENTS.gilt;
  svg.innerHTML = [
    '<defs>',
    '<linearGradient id="lamp-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7a52"/><stop offset=".45" stop-color="#1f5a3c"/><stop offset="1" stop-color="#123323"/></linearGradient>',
    `<radialGradient id="lamp-foot" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#e3c77d"/><stop offset=".6" stop-color="${gilt}"/><stop offset="1" stop-color="#6e5726"/></radialGradient>`,
    '</defs>',
    '<ellipse class="lamp-foot" cx="80" cy="12" rx="36" ry="12" fill="url(#lamp-foot)"/>',
    '<rect class="lamp-shade" x="14" y="14" width="132" height="30" rx="15" fill="url(#lamp-glass)"/>',
    '<rect class="lamp-lit" x="22" y="18" width="116" height="9" rx="4.5" fill="#bfe8c9"/>',
    `<circle cx="16" cy="29" r="6" fill="${gilt}"/><circle cx="144" cy="29" r="6" fill="${gilt}"/>`,
    `<path d="M104 44 l2 4 l2 4 l2 4" stroke="${gilt}" stroke-width="2" stroke-dasharray="2 2" fill="none"/>`,
  ].join('');
  return svg;
}

interface Drop {
  x: number;
  y: number;
  speed: number;
  len: number;
  rest: number;
}

/** Slowly running drop shadows in the window light (2D canvas). Runs only while it rains. */
class Rain {
  private drops: Drop[] = [];
  private frame = 0;
  private running = false;
  private readonly ctx: CanvasRenderingContext2D | null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    canvas.width = 640;
    canvas.height = 810;
    this.ctx = canvas.getContext('2d');
    for (let i = 0; i < 46; i++) this.drops.push(this.drop(Math.random() * canvas.height));
  }

  private drop(y: number): Drop {
    return { x: Math.random() * this.canvas.width, y, speed: 0.25 + Math.random() * 0.9, len: 8 + Math.random() * 22, rest: Math.random() * 120 };
  }

  run(on: boolean): void {
    if (on === this.running || !this.ctx) return;
    this.running = on;
    if (on) this.frame = requestAnimationFrame(this.tick);
    else {
      cancelAnimationFrame(this.frame);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  private tick = () => {
    const ctx = this.ctx!;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.lineCap = 'round';
    for (const d of this.drops) {
      // Drops run in jerks: they rest, then slide on.
      if (d.rest > 0) d.rest--;
      else {
        d.y += d.speed;
        if (Math.random() < 0.004) d.rest = 30 + Math.random() * 90;
      }
      if (d.y - d.len > this.canvas.height) Object.assign(d, this.drop(-20));
      const g = ctx.createLinearGradient(d.x, d.y - d.len, d.x, d.y);
      g.addColorStop(0, 'rgba(0, 0, 0, 0)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.len);
      ctx.lineTo(d.x + 1, d.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.arc(d.x + 1, d.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.running) this.frame = requestAnimationFrame(this.tick);
  };
}
