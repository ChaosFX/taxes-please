import type { Beisl, Condition, Content, Talk, TalkNode, VariantText } from './types';

/*
 * Load checks for the evening in the Beisl (SPEC 3, ab 0.9.0): figures,
 * hunches, `metagame.beisl`, `Day.evening` with its talks, tone words and the
 * new forms of conditions. Each problem names its place in the content.
 */

const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const isHalf = (n: number) => Math.abs(n * 2 - Math.round(n * 2)) < 1e-9;

function duplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) (seen.has(id) ? dup : seen).add(id);
  return [...dup];
}

/** Asterisks for stage directions come in pairs (SPEC 3, Knoten). */
function starsPaired(text: string): boolean {
  return (text.match(/\*/g) ?? []).length % 2 === 0;
}

/** Where leaks and hunches are given: the first day of each id. */
export interface Givers {
  leaks: Map<string, number>;
  hunches: Map<string, number>;
  /** Days with `evening.beisl`. */
  beislDays: Set<number>;
}

function eachTalk(c: Content, fn: (day: number, talk: { nodes: Record<string, TalkNode> }) => void): void {
  for (const d of [...c.days].sort((a, b) => a.day - b.day)) {
    const b = d.evening?.beisl;
    if (!b) continue;
    fn(d.day, b.opening);
    for (const t of b.talks) fn(d.day, t);
  }
}

export function givers(c: Content): Givers {
  const leaks = new Map<string, number>();
  const hunches = new Map<string, number>();
  const beislDays = new Set(c.days.filter((d) => d.evening?.beisl).map((d) => d.day));
  const add = (m: Map<string, number>, id: string | undefined, day: number) => id !== undefined && !m.has(id) && m.set(id, day);
  eachTalk(c, (day, talk) => {
    for (const n of Object.values(talk.nodes)) {
      add(hunches, n.hunch, day);
      for (const a of n.answers ?? []) {
        add(leaks, a.leak, day);
        add(leaks, a.loose?.leak, day);
        add(hunches, a.hunch, day);
      }
    }
  });
  return { leaks, hunches, beislDays };
}

/**
 * The forms of conditions new in 0.9.0 (`trust`, `leak`, `hunch`, `evening`;
 * inside an evening also `slot`, `listening`, `loose`). Returns false for any
 * other form, which the caller checks.
 */
export function checkNewForm(
  c: Content,
  g: Givers,
  cond: Condition,
  where: string,
  at: { day: number; evening: Beisl | null; end?: boolean },
  problems: string[],
): boolean {
  if ('errors' in cond) {
    const [from, to] = cond.errors.days;
    const { max } = cond.errors;
    if (!Number.isInteger(from) || !Number.isInteger(to)) problems.push(`${where}: errors.days braucht zwei ganze Zahlen`);
    else if (from > to) problems.push(`${where}: errors.days von Tag ${from} liegt nach bis Tag ${to}`);
    else {
      for (const d of [from, to]) if (!c.days.some((x) => x.day === d)) problems.push(`${where}: errors.days nennt Tag ${d}, den es nicht gibt`);
      if (to > at.day) problems.push(`${where}: errors.days reicht bis Tag ${to}, nach Tag ${at.day}`);
      else if (to === at.day && !at.evening && !at.end) problems.push(`${where}: errors.days reicht bis Tag ${to}, das geht am selben Tag nur mit at „end“ oder im Abend`);
    }
    if (!Number.isInteger(max) || max < 0) problems.push(`${where}: errors.max ${max} ist keine ganze Zahl ab 0`);
    return true;
  }
  if ('trust' in cond) {
    const [fig, n] = cond.trust;
    if (!c.figures?.some((f) => f.id === fig)) problems.push(`${where}: trust nennt die unbekannte Figur ${fig}`);
    if (!(n >= 0 && n <= 3)) problems.push(`${where}: trust ${n} liegt nicht zwischen 0 und 3`);
    return true;
  }
  if ('leak' in cond) {
    const d = g.leaks.get(cond.leak);
    if (d === undefined) problems.push(`${where}: Mosaikstein ${cond.leak} wird von keiner Antwort vergeben`);
    else if (d >= at.day) problems.push(`${where}: Mosaikstein ${cond.leak} wird erst am Abend von Tag ${d} vergeben, nicht an einem früheren Abend`);
    return true;
  }
  if ('hunch' in cond) {
    const d = g.hunches.get(cond.hunch);
    if (!c.hunches?.some((h) => h.id === cond.hunch)) problems.push(`${where}: unbekannte Ahnung ${cond.hunch}`);
    else if (d === undefined) problems.push(`${where}: Ahnung ${cond.hunch} wird in keinem Gespräch vergeben`);
    else if (at.evening ? d > at.day : d >= at.day) problems.push(`${where}: Ahnung ${cond.hunch} wird erst am Abend von Tag ${d} vergeben`);
    return true;
  }
  if ('evening' in cond) {
    if (cond.evening >= at.day) problems.push(`${where}: evening nennt Tag ${cond.evening}, nicht früher als Tag ${at.day}`);
    else if (!g.beislDays.has(cond.evening)) problems.push(`${where}: evening nennt Tag ${cond.evening}, der keinen Abend im Beisl hat`);
    return true;
  }
  if ('slot' in cond || 'listening' in cond || 'loose' in cond) {
    const form = Object.keys(cond)[0];
    if (!at.evening) problems.push(`${where}: ${form} gibt es nur in Knoten und Antworten eines Abends`);
    else if ('slot' in cond && !at.evening.slots.includes(cond.slot)) problems.push(`${where}: slot ${cond.slot} ist kein Platz aus beisl.slots`);
    return true;
  }
  return false;
}

/** Every new check of SPEC 3 for figures, hunches, `metagame.beisl` and `Day.evening`. */
export function checkEvenings(c: Content, walkCondition: (cond: Condition, where: string, day: number, beisl: Beisl) => void): string[] {
  const problems: string[] = [];
  const figures = new Map((c.figures ?? []).map((f) => [f.id, f]));
  const isFigure = (id: string) => figures.has(id);
  const hunchIds = new Set((c.hunches ?? []).map((h) => h.id));

  for (const d of duplicates((c.figures ?? []).map((f) => f.id))) problems.push(`Figuren-ID doppelt: ${d}`);
  for (const f of c.figures ?? []) {
    if (!isHalf(f.trust)) problems.push(`Figur ${f.id}: trust ${f.trust} ist kein Vielfaches von 0,5`);
    if (f.listens && !f.hat) problems.push(`Figur ${f.id}: listens braucht einen hat`);
  }
  for (const d of duplicates((c.hunches ?? []).map((h) => h.id))) problems.push(`Ahnungs-ID doppelt: ${d}`);
  for (const h of c.hunches ?? []) if (!isFigure(h.from)) problems.push(`Ahnung ${h.id}: from nennt die unbekannte Figur ${h.from}`);

  // Tone words: required once an answer has one, every key used (SPEC 3, texts.tones).
  const tones = c.texts.tones;
  const usedTones = new Set<string>();
  const tone = (t: string | undefined, where: string) => {
    if (t === undefined) return;
    usedTones.add(t);
    if (!tones) problems.push(`${where}: Tonwort „${t}“, aber texts.tones fehlt`);
    else if (!(t in tones)) problems.push(`${where}: Tonwort „${t}“ fehlt in texts.tones`);
  };

  // metagame.beisl of every act file.
  for (const { act, metagame: m } of c.metagames ?? []) {
    const at = `metagame (Akt ${act})`;
    const ck = m.clock;
    if (ck.startRested !== undefined && minutesOf(ck.startRested) >= minutesOf(ck.start)) {
      problems.push(`${at}: clock.startRested ${ck.startRested} muss vor clock.start ${ck.start} liegen`);
    }
    const b = m.beisl;
    if (!b) continue;
    b.slots.forEach((s, i) => {
      const prev = b.slots[i - 1];
      if (prev !== undefined && minutesOf(s) <= minutesOf(prev)) problems.push(`${at}: beisl.slots ${s} muss nach ${prev} liegen (streng aufsteigend)`);
    });
    const last = b.slots.at(-1)!;
    if (minutesOf(b.close) <= minutesOf(last)) problems.push(`${at}: beisl.close ${b.close} muss nach dem letzten Platz ${last} liegen`);
    if (b.phases[0] && b.phases[0].from !== b.slots[0]) problems.push(`${at}: beisl.phases beginnt mit ${b.phases[0].from}, nicht mit dem ersten Platz ${b.slots[0]}`);
    b.phases.forEach((p, i) => {
      if (!b.slots.includes(p.from)) problems.push(`${at}: beisl.phases ${p.from} ist kein Platz aus beisl.slots`);
      const prev = b.phases[i - 1];
      if (prev && minutesOf(p.from) <= minutesOf(prev.from)) problems.push(`${at}: beisl.phases ${p.from} muss nach ${prev.from} liegen`);
    });
    if (b.fifth) {
      if (!isFigure(b.fifth.from)) problems.push(`${at}: beisl.fifth.from nennt die unbekannte Figur ${b.fifth.from}`);
      tone(b.fifth.accept.tone, `${at}, beisl.fifth.accept`);
      tone(b.fifth.decline.tone, `${at}, beisl.fifth.decline`);
      for (const [k, v] of [['text', b.fifth.text], ['accept', b.fifth.accept.text], ['decline', b.fifth.decline.text]] as const) {
        if (!starsPaired(v)) problems.push(`${at}: beisl.fifth.${k} hat ungepaarte Sternchen`);
      }
    }
    if (!starsPaired(b.newspaper)) problems.push(`${at}: beisl.newspaper hat ungepaarte Sternchen`);
  }

  const talkIds: string[] = [];
  for (const day of [...c.days].sort((a, b) => a.day - b.day)) {
    const ev = day.evening;
    if (!ev) continue;
    const at = `Tag ${day.day}, evening`;
    for (const [k, v] of [['card', ev.card], ['missWarning', ev.missWarning], ['home.text', ev.home.text], ['home.note.text', ev.home.note?.text]] as const) {
      if (v !== undefined && !starsPaired(v)) problems.push(`${at}.${k}: ungepaarte Sternchen`);
    }
    const eb = ev.beisl;
    if (!eb) continue;
    const beisl = (c.metagames ?? []).find((m) => m.days.includes(day.day))?.metagame.beisl;
    if (!beisl) {
      problems.push(`${at}: ein Abend mit beisl braucht metagame.beisl in derselben Inhaltsdatei`);
      continue;
    }
    const isSlot = (s: string) => beisl.slots.includes(s);
    const slotProblem = (s: string, label: string) => !isSlot(s) && problems.push(`${at}.beisl, ${label}: ${s} ist kein Platz aus beisl.slots`);
    for (const [k, v] of [['board', eb.board], ['closeText', eb.closeText], ['mat.note', eb.mat?.note]] as const) {
      if (v !== undefined && !starsPaired(v)) problems.push(`${at}.beisl.${k}: ungepaarte Sternchen`);
    }

    // Presence: figures, seats, times of figure and hat.
    eb.present.forEach((p, i) => {
      const label = `present.${i} (${p.figure})`;
      if (!isFigure(p.figure)) problems.push(`${at}.beisl, ${label}: unbekannte Figur ${p.figure}`);
      for (const [k, v] of [['from', p.from], ['to', p.to], ['hatFrom', p.hatFrom], ['hatTo', p.hatTo]] as const) if (v !== undefined) slotProblem(v, `${label}.${k}`);
      if (minutesOf(p.from) > minutesOf(p.to)) problems.push(`${at}.beisl, ${label}: from ${p.from} liegt nach to ${p.to}`);
      if (p.hatFrom !== undefined && minutesOf(p.hatFrom) > minutesOf(p.from)) problems.push(`${at}.beisl, ${label}: hatFrom ${p.hatFrom} liegt nach from ${p.from}`);
      if (p.hatTo !== undefined && minutesOf(p.hatTo) < minutesOf(p.to)) problems.push(`${at}.beisl, ${label}: hatTo ${p.hatTo} liegt vor to ${p.to}`);
    });
    for (const s of beisl.slots) {
      const q = minutesOf(s);
      const bySeat = new Map<string, string[]>();
      for (const p of eb.present) if (q >= minutesOf(p.from) && q <= minutesOf(p.to)) bySeat.set(p.seat, [...(bySeat.get(p.seat) ?? []), p.figure]);
      for (const [seat, who] of bySeat) if (who.length > 1) problems.push(`${at}.beisl: Platz ${seat} ist um ${s} doppelt besetzt (${who.join(', ')})`);
    }
    (eb.ticker ?? []).forEach((t, i) => {
      slotProblem(t.at, `ticker.${i}.at`);
      if (!starsPaired(t.text)) problems.push(`${at}.beisl, ticker.${i}: ungepaarte Sternchen`);
    });
    const seated = (fig: string, s: string) => eb.present.some((p) => p.figure === fig && minutesOf(s) >= minutesOf(p.from) && minutesOf(s) <= minutesOf(p.to));

    const checkTalk = (talk: { figure: string; start: string; nodes: Record<string, TalkNode> }, label: string, opening: boolean, t?: Talk) => {
      if (!isFigure(talk.figure)) problems.push(`${label}: unbekannte Figur ${talk.figure}`);
      if (t) {
        talkIds.push(t.id);
        slotProblem(t.from, `Gespräch ${t.id}, from`);
        slotProblem(t.to, `Gespräch ${t.id}, to`);
        if (minutesOf(t.from) > minutesOf(t.to)) problems.push(`${label}: from ${t.from} liegt nach to ${t.to}`);
        const outside = beisl.slots.filter((s) => minutesOf(s) >= minutesOf(t.from) && minutesOf(s) <= minutesOf(t.to) && !seated(t.figure, s));
        if (outside.length) problems.push(`${label}: ${t.figure} sitzt um ${outside.join(', ')} nicht an ihrem Platz`);
      }
      const ids = Object.keys(talk.nodes);
      const known = (id: string | undefined, what: string) => id !== undefined && !(id in talk.nodes) && problems.push(`${label}: ${what} zeigt auf den unbekannten Knoten ${id}`);
      known(talk.start, 'start');
      const variants = (v: VariantText | undefined, where: string) => {
        if (v === undefined) return;
        const list = typeof v === 'string' ? [{ text: v }] : v;
        list.forEach((x, i) => {
          if (!starsPaired(x.text)) problems.push(`${where}: ungepaarte Sternchen`);
          if ('if' in x && x.if !== undefined) walkCondition(x.if, `${where}.${i}.if`, day.day, beisl);
        });
        if (typeof v !== 'string' && v.at(-1)?.if !== undefined) problems.push(`${where}: die letzte Fassung darf kein if haben`);
      };
      for (const [id, n] of Object.entries(talk.nodes)) {
        const nl = `${label}, Knoten ${id}`;
        variants(n.text, `${nl}.text`);
        if ((n.skip === undefined) !== (n.skipTo === undefined)) problems.push(`${nl}: skip und skipTo gibt es nur zusammen`);
        known(n.skipTo, `${nl}.skipTo`);
        if (n.skip) walkCondition(n.skip, `${nl}.skip`, day.day, beisl);
        if (n.hunch !== undefined && !hunchIds.has(n.hunch)) problems.push(`${nl}: unbekannte Ahnung ${n.hunch}`);
        (n.answers ?? []).forEach((a, i) => {
          const al = `${nl}, Antwort ${i + 1}`;
          if (!opening && a.tone === undefined) problems.push(`${al}: tone fehlt`);
          tone(a.tone, al);
          if (!starsPaired(a.text)) problems.push(`${al}.text: ungepaarte Sternchen`);
          if (a.loose && !starsPaired(a.loose.text)) problems.push(`${al}.loose.text: ungepaarte Sternchen`);
          variants(a.reply, `${al}.reply`);
          known(a.next, `${al}.next`);
          if (a.if) walkCondition(a.if, `${al}.if`, day.day, beisl);
          if (a.trust !== undefined && !isHalf(a.trust)) problems.push(`${al}: trust ${String(a.trust).replace('.', ',')} ist kein Vielfaches von 0,5`);
          if (a.hunch !== undefined && !hunchIds.has(a.hunch)) problems.push(`${al}: unbekannte Ahnung ${a.hunch}`);
          if (a.fifth && !beisl.fifth) problems.push(`${al}: fifth gibt es nur mit metagame.beisl.fifth`);
        });
      }
      // Every node is reached from `start` over `next` and `skipTo`.
      const reached = new Set<string>();
      const todo = [talk.start];
      while (todo.length) {
        const id = todo.pop()!;
        if (reached.has(id) || !(id in talk.nodes)) continue;
        reached.add(id);
        const n = talk.nodes[id]!;
        if (n.skipTo) todo.push(n.skipTo);
        for (const a of n.answers ?? []) if (a.next) todo.push(a.next);
      }
      for (const id of ids) if (!reached.has(id)) problems.push(`${label}: Knoten ${id} ist nicht erreichbar`);
    };
    checkTalk(eb.opening, `${at}.beisl.opening`, true);
    for (const t of eb.talks) checkTalk(t, `Tag ${day.day}, Gespräch ${t.id}`, false, t);
  }
  for (const d of duplicates(talkIds)) problems.push(`Gesprächs-ID doppelt: ${d}`);
  if (tones) for (const k of Object.keys(tones)) if (!usedTones.has(k)) problems.push(`texts.tones: Schlüssel „${k}“ wird in keiner Antwort verwendet`);
  return problems;
}
