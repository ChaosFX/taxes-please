/**
 * Sound effects, phone ring, office ambience and music (SPEC 7, optional).
 *
 * Files live in `public/audio/` (CC0, sources in `public/audio/QUELLEN.md`).
 * Short effects play through Web Audio (low latency, may overlap); the long
 * ambience loop streams through an <audio> element so it is not decoded into
 * memory as a whole. Everything fails silently: the game never depends on sound.
 */

export type SoundName = 'stamp' | 'paper' | 'file' | 'phone' | 'pencil';

export const SOUND_FILES: Record<SoundName, readonly string[]> = {
  stamp: ['stempel-1.mp3', 'stempel-2.mp3', 'stempel-3.mp3'],
  paper: ['papier-1.mp3', 'papier-2.mp3'],
  file: ['ablage-1.mp3', 'ablage-2.mp3'],
  phone: ['telefon.mp3'],
  pencil: ['bleistift.mp3'],
};
export const AMBIENT_FILE = 'buero.mp3';
/** Seamless loop (rendered so the tail wraps into the start); plays via Web Audio `loop`. */
export const MUSIC_FILE = 'musik-akt1.mp3';

/** Ambience sits under the effects. */
const AMBIENT_LEVEL = 0.5;
/** Music sits under everything else. */
const MUSIC_LEVEL = 0.35;
/** Chalk drawn (bright, short) and wiped (duller, longer). */
const CHALK: Record<Exclude<ChimeName, 'glass'>, { dur: number; freq: number }> = { chalk: { dur: 0.18, freq: 3200 }, wipe: { dur: 0.3, freq: 1800 } };
/** The music under the Beisl, relative to the office. */
const DUCK_LEVEL = 0.5;
const EFFECT_LEVEL: Record<SoundName, number> = { stamp: 1, paper: 0.6, file: 0.6, phone: 0.7, pencil: 0.6 };
/** Fade for switching music on and off (s); avoids clicks. */
const FADE_SECONDS = 0.08;
/** Paper rustle is not repeated faster than this (ms). */
const PAPER_COOLDOWN = 250;

/** Slider position 0..1 to gain; squared so the slider feels even to the ear. */
export function gainFor(volume: number): number {
  const v = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0));
  return v * v;
}

/** Picks a variant index, never the same one twice in a row when there is a choice. */
export function nextVariant(count: number, last: number, random: () => number = Math.random): number {
  if (count <= 1) return 0;
  const i = Math.floor(random() * (count - 1));
  return i >= last && last >= 0 ? i + 1 : i;
}

/** Short synthetic sounds of the Beisl (SPEC 7.11): a glass, a chalk stroke drawn or wiped. */
export type ChimeName = 'glass' | 'chalk' | 'wipe';

export interface Sound {
  /** Call from a user gesture; browsers only allow audio after one. Starts the ambience. */
  unlock(): void;
  setVolume(volume: number): void;
  setMusic(volume: number): void;
  play(name: SoundName): void;
  /** A short synthetic sound, quiet, through the same volume. */
  chime(name: ChimeName): void;
  /** The music of the act plays quieter (in the Beisl, until it has its own). */
  duck(on: boolean): void;
}

export function createSound(volume: number, music: number, base = `${import.meta.env.BASE_URL}audio/`): Sound {
  let gain = gainFor(volume);
  let musicGain = gainFor(music) * MUSIC_LEVEL;
  let ducked = false;
  const musicTarget = () => musicGain * (ducked ? DUCK_LEVEL : 1);
  let musicNode: GainNode | null = null;
  let unlocked = false;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  const buffers = new Map<string, Promise<AudioBuffer | null>>();
  const last: Record<SoundName, number> = { stamp: -1, paper: -1, file: -1, phone: -1, pencil: -1 };
  let lastPaper = -Infinity;
  let ambient: HTMLAudioElement | null = null;

  const context = (): AudioContext | null => {
    if (ctx) return ctx;
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = gain;
      master.connect(ctx.destination);
      musicNode = ctx.createGain();
      musicNode.gain.value = musicTarget();
      musicNode.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  };

  const load = (file: string): Promise<AudioBuffer | null> => {
    let p = buffers.get(file);
    if (!p) {
      const c = context();
      p = c
        ? fetch(base + file)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${file}: ${r.status}`))))
            .then((data) => c.decodeAudioData(data))
            .catch(() => null)
        : Promise.resolve(null);
      buffers.set(file, p);
    }
    return p;
  };

  const syncAmbient = () => {
    if (!unlocked) return;
    if (!ambient) {
      try {
        ambient = new Audio(base + AMBIENT_FILE);
        ambient.loop = true;
        ambient.preload = 'auto';
      } catch {
        return;
      }
    }
    ambient.volume = gain * AMBIENT_LEVEL;
    if (gain > 0 && document.visibilityState !== 'hidden') ambient.play().catch(() => undefined);
    else ambient.pause();
  };

  /**
   * Music: decoded only once it is wanted (slider above 0 after the first user
   * action). Slider 0 fades out and stops the loop; above 0 it resumes where it
   * stopped. Gain changes ramp so switching never clicks.
   */
  let musicSource: AudioBufferSourceNode | null = null;
  let musicOffset = 0;
  let musicStartedAt = 0;
  let musicRequest = 0;

  const ramp = (node: GainNode, value: number) => {
    const c = node.context;
    node.gain.cancelScheduledValues(c.currentTime);
    node.gain.setValueAtTime(node.gain.value, c.currentTime);
    node.gain.linearRampToValueAtTime(value, c.currentTime + FADE_SECONDS);
  };

  const startMusic = () => {
    if (musicSource || musicGain === 0 || !unlocked) return;
    const request = ++musicRequest;
    void load(MUSIC_FILE).then((buf) => {
      // The slider may have gone back to 0 while the file was loading.
      if (!buf || !ctx || !musicNode || request !== musicRequest || musicSource || musicGain === 0) return;
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(musicNode);
        musicNode.gain.setValueAtTime(0, ctx.currentTime);
        src.start(0, musicOffset % buf.duration);
        musicStartedAt = ctx.currentTime - musicOffset;
        musicSource = src;
        ramp(musicNode, musicTarget());
      } catch {
        /* no music */
      }
    });
  };

  const stopMusic = () => {
    musicRequest++;
    const src = musicSource;
    if (!src || !ctx || !musicNode) return;
    musicSource = null;
    musicOffset = ctx.currentTime - musicStartedAt;
    ramp(musicNode, 0);
    try {
      src.stop(ctx.currentTime + FADE_SECONDS);
    } catch {
      /* already stopped */
    }
  };

  document.addEventListener('visibilitychange', () => {
    syncAmbient();
    // Music runs in the AudioContext; pause it together with the tab.
    if (!unlocked || !ctx) return;
    if (document.visibilityState === 'hidden') ctx.suspend().catch(() => undefined);
    else ctx.resume().catch(() => undefined);
  });

  return {
    unlock() {
      if (unlocked) return;
      unlocked = true;
      const c = context();
      c?.resume().catch(() => undefined);
      Object.values(SOUND_FILES).flat().forEach((f) => void load(f));
      syncAmbient();
      startMusic();
    },
    setMusic(v) {
      musicGain = gainFor(v) * MUSIC_LEVEL;
      if (musicGain === 0) stopMusic();
      else if (musicSource && musicNode) ramp(musicNode, musicTarget());
      else startMusic();
    },
    setVolume(v) {
      gain = gainFor(v);
      if (master) master.gain.value = gain;
      syncAmbient();
    },
    duck(on) {
      if (on === ducked) return;
      ducked = on;
      if (musicSource && musicNode) ramp(musicNode, musicTarget());
    },
    chime(name) {
      if (!unlocked || gain === 0) return;
      const c = context();
      if (!c || !master) return;
      try {
        const now = c.currentTime;
        const g = c.createGain();
        g.connect(master);
        if (name === 'glass') {
          // Two thin partials that ring out: a glass set down on the bar.
          for (const [f, level] of [[2100, 0.07], [3170, 0.03]] as const) {
            const o = c.createOscillator();
            const og = c.createGain();
            o.frequency.value = f;
            og.gain.setValueAtTime(level, now);
            og.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
            o.connect(og).connect(g);
            o.start(now);
            o.stop(now + 0.5);
          }
          return;
        }
        // Chalk: a short band of noise, brighter when drawn than when wiped.
        const { dur, freq } = CHALK[name];
        const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        const src = c.createBufferSource();
        const band = c.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = freq;
        g.gain.value = 0.22;
        src.buffer = buf;
        src.connect(band).connect(g);
        src.start(now);
      } catch {
        /* no sound */
      }
    },
    play(name) {
      if (!unlocked || gain === 0) return;
      if (name === 'paper') {
        const now = performance.now();
        if (now - lastPaper < PAPER_COOLDOWN) return;
        lastPaper = now;
      }
      const files = SOUND_FILES[name];
      const i = nextVariant(files.length, last[name]);
      last[name] = i;
      const c = context();
      void load(files[i]!).then((buf) => {
        if (!buf || !c || !master) return;
        try {
          const src = c.createBufferSource();
          src.buffer = buf;
          const g = c.createGain();
          g.gain.value = EFFECT_LEVEL[name];
          src.connect(g).connect(master);
          src.start();
        } catch {
          /* no sound */
        }
      });
    },
  };
}
