import { z } from 'zod';

/** Schema exactly mirroring content/*.json (SPEC 3). Types are inferred from it. */

export const StampSchema = z.enum(['bescheid', 'ergaenzung']);
export const PositionVerdictSchema = z.enum(['anerkennen', 'streichen', 'offen']);
/** Correct value of a decision that no option answers; to be clarified by Ergänzungsersuchen. */
export const OFFEN = 'offen';

export const RuleSchema = z.object({
  id: z.string().min(1),
  day: z.number().int().positive(),
  title: z.string().min(1),
  text: z.string().min(1),
  source: z.string().min(1),
  sourceUrl: z.string().url(),
  hint: z.literal(true).optional(),
});

const text = z.string().min(1);

export const ToolSchema = z.enum(['calculator', 'calendar', 'pinboard', 'drawer', 'marking']);

export const EventEffectsSchema = z.strictObject({
  /** Quarter hours the choice costs, ≤ 0 (SPEC 3). */
  time: z.number().int().max(0, 'effects.time darf nicht über 0 liegen'),
  rating: z.number().int(),
  gerri: z.number().int(),
  home: z.number().int(),
});

/** A text that is still a draft (SPEC 3); no effect in the game, listed by `npm run content:report`. */
const provisional = z.literal(true).optional();

/**
 * When in the day a story event appears (SPEC 3): at the start (default), right
 * after an Akte of that day is in the outbox, or at the end before the summary.
 */
export const StoryAtSchema = z.union([z.literal('start'), z.literal('end'), z.strictObject({ case: text })]);
const at = StoryAtSchema.optional();

/** A cut-out article from Sedlak's folder: date and margin note (SPEC 3, 7.8). */
export const ClippingSchema = z.strictObject({ date: text, note: text.optional(), noteFrom: text.optional() });

/**
 * Condition of a story event (SPEC 3, Bedingungen). `slot`, `listening` and
 * `loose` exist only in the nodes and answers of an evening (ab 0.9.0; the loader checks).
 */
export type Condition =
  | { flag: string }
  | { case: string; stamp: 'bescheid' | 'ergaenzung' }
  | { answered: string }
  | { late: number }
  | { trust: [string, number] }
  | { leak: string }
  | { hunch: string }
  | { evening: number }
  | { errors: { days: [number, number]; max: number } }
  | { slot: string }
  | { listening: boolean }
  | { loose: boolean }
  | { not: Condition }
  | { all: Condition[] }
  | { any: Condition[] };

/** `HH:MM` on a quarter hour. */
const clockTime = z
  .string()
  .regex(/^([01]\d|2[0-3]):(00|15|30|45)$/, 'Uhrzeit im Format HH:MM auf einer Viertelstunde');

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.strictObject({ flag: text }),
    z.strictObject({ case: text, stamp: StampSchema }),
    z.strictObject({ answered: text }),
    z.strictObject({ late: z.number().int().positive() }),
    z.strictObject({ trust: z.tuple([text, z.number()]) }),
    z.strictObject({ leak: text }),
    z.strictObject({ hunch: text }),
    z.strictObject({ evening: z.number().int().positive() }),
    // Ab 0.9.2. Integers, order and days are checked by the loader, so the message names the event.
    z.strictObject({ errors: z.strictObject({ days: z.tuple([z.number(), z.number()]), max: z.number() }) }),
    z.strictObject({ slot: clockTime }),
    z.strictObject({ listening: z.boolean() }),
    z.strictObject({ loose: z.boolean() }),
    z.strictObject({ not: ConditionSchema }),
    z.strictObject({ all: z.array(ConditionSchema).min(1, 'all darf nicht leer sein') }),
    z.strictObject({ any: z.array(ConditionSchema).min(1, 'any darf nicht leer sein') }),
  ]),
);
const condition = ConditionSchema.optional();

export const NoteEventSchema = z.strictObject({
  type: z.literal('note'),
  from: text,
  text,
  title: text.optional(),
  keep: z.enum(['drawer', 'home']).optional(),
  at,
  condition,
  provisional,
});

export const StoryEventSchema = z.discriminatedUnion('type', [
  NoteEventSchema,
  z.strictObject({ type: z.literal('dialog'), from: text, text, at, condition, provisional }),
  z.strictObject({ type: z.literal('newspaper'), from: text, headline: text, text, clipping: ClippingSchema.optional(), at, condition, provisional }),
  z.strictObject({ type: z.literal('call'), from: text, text, at, condition, provisional }),
  z.strictObject({ type: z.literal('unlock'), feature: ToolSchema, at, provisional }),
  z.strictObject({
    type: z.literal('event'),
    id: text,
    text,
    at,
    condition,
    provisional,
    options: z
      .array(z.strictObject({ text, effects: EventEffectsSchema, sets: z.array(text) }))
      .min(2, 'eine Ereigniskarte braucht mindestens zwei Optionen')
      .max(3, 'eine Ereigniskarte hat höchstens drei Optionen'),
  }),
  z.strictObject({ type: z.literal('actSummary'), act: z.number().int().positive(), provisional }),
]);

/**
 * Where a clue is found: a line of a paper, or the office stamp of the
 * representative (SPEC 3, Fragen); ab 0.9.0 also a hunch from the Beisl.
 */
export const ClueSchema = z.union([
  z.strictObject({ case: text, document: text, line: text, given: z.literal(true).optional(), source: z.enum(['auto', 'pin']).optional() }),
  z.strictObject({ case: text, field: text, given: z.literal(true).optional(), source: z.enum(['auto', 'pin']).optional() }),
  z.strictObject({ hunch: text }),
]);

/** An open question on the pinboard (SPEC 3, 7.6). */
export const QuestionSchema = z.strictObject({
  id: text,
  text,
  from: text.optional(),
  group: text.optional(),
  after: text.optional(),
  clues: z.array(ClueSchema).min(1),
  answer: z.strictObject({ text, from: text.optional() }),
  provisional,
});


// ---------- Evening in the Beisl (SPEC 3, ab 0.9.0) ----------

/** A text, or variants `{ if, text }` of which the first that holds counts; the last has no `if`. */
export const VariantTextSchema = z.union([text, z.array(z.strictObject({ if: ConditionSchema.optional(), text })).min(1)]);

export const MoodSchema = z.enum(['neutral', 'freundlich', 'verschlossen']);

/** Change of trust: a multiple of 0.5 between −3 and 3 (the step is checked by the loader). */
const trustDelta = z.number().min(-3).max(3);

export const TalkAnswerSchema = z.strictObject({
  tone: text.optional(),
  text,
  if: ConditionSchema.optional(),
  loose: z.strictObject({ text, leak: text.optional(), mat: text.optional() }).optional(),
  reply: VariantTextSchema.optional(),
  mood: MoodSchema.optional(),
  next: text.optional(),
  trust: trustDelta.optional(),
  leak: text.optional(),
  mat: text.optional(),
  breach: z.literal(true).optional(),
  fifth: z.literal(true).optional(),
  hunch: text.optional(),
});

export const TalkNodeSchema = z.strictObject({
  text: VariantTextSchema,
  mood: MoodSchema.optional(),
  mat: text.optional(),
  hunch: text.optional(),
  skip: ConditionSchema.optional(),
  skipTo: text.optional(),
  answers: z.array(TalkAnswerSchema).min(1, 'ein Knoten mit answers braucht mindestens eine Antwort').max(4, 'höchstens vier Antworten').optional(),
});

const nodes = z.record(z.string(), TalkNodeSchema);

export const SeatSchema = z.enum(['schank', 'stammtisch1', 'stammtisch2', 'stammtisch3', 'ecktisch']);

export const OpeningSchema = z.strictObject({ figure: text, start: text, nodes });

export const TalkSchema = z.strictObject({ id: text, figure: text, from: clockTime, to: clockTime, start: text, nodes });

export const BeislEveningSchema = z.strictObject({
  board: text,
  present: z.array(
    z.strictObject({ figure: text, seat: SeatSchema, from: clockTime, to: clockTime, hatFrom: clockTime.optional(), hatTo: clockTime.optional() }),
  ),
  ticker: z.array(z.strictObject({ at: clockTime, text })).optional(),
  opening: OpeningSchema,
  talks: z.array(TalkSchema),
  maxTalks: z.number().int().min(1).optional(),
  closeText: text,
  mat: z.strictObject({ note: text, noteFrom: text }).optional(),
});

export const EveningSchema = z.strictObject({
  kind: z.enum(['gross', 'kurz', 'besonders', 'daheim']),
  card: text,
  missWarning: text.optional(),
  home: z.strictObject({
    text,
    note: z.strictObject({ type: z.literal('note'), from: text, text, title: text.optional(), provisional }).optional(),
  }),
  beisl: BeislEveningSchema.optional(),
  provisional,
});

/** A figure of the Beisl (SPEC 3, Figuren). The code knows none of them. */
export const FigureSchema = z.strictObject({
  id: text,
  name: text,
  short: text,
  role: text,
  initials: text,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Farbe im Format #rrggbb'),
  trust: z.number().min(0).max(3),
  hat: z.strictObject({ shape: z.enum(['kappe', 'hut', 'schirm']), label: text }).optional(),
  listens: z.literal(true).optional(),
  busy: text.optional(),
  provisional,
});

export const HunchSchema = z.strictObject({ id: text, from: text, text, provisional });

export const DaySchema = z.object({
  day: z.number().int().positive(),
  intro: text,
  stamps: z.array(StampSchema).min(1),
  cases: z.array(text),
  storyEvents: z.array(StoryEventSchema),
  questions: z.array(QuestionSchema).optional(),
  /** Quarter hours per Akte on this day (SPEC 3, Metagame). */
  caseTime: z.number().int().min(1).optional(),
  /** The evening after the day (SPEC 3, Abend, ab 0.9.0). */
  evening: EveningSchema.optional(),
});

export const DocumentSchema = z.object({
  kind: z.enum(['erklaerung', 'beleg']),
  title: text,
  lines: z.array(z.tuple([z.string(), z.string()])),
  stamp: text.optional(),
});

export const PositionSchema = z.object({
  id: text,
  label: text,
  amount: z.number().nonnegative(),
  correct: PositionVerdictSchema,
  rules: z.array(text),
  explanation: z.string(),
});

/** Single question of a `steuerpflicht` Akte. */
export const DecisionSchema = z.object({
  question: text,
  options: z.array(text).min(2),
  correct: text,
  rules: z.array(text),
  explanation: z.string(),
});

/** Amount in euro with at most two decimals (compared in whole cents). */
const euro = z
  .number()
  .nonnegative()
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, { message: 'höchstens zwei Nachkommastellen' });

/** An option is a key into `texts.optionLabels`, or carries its label itself. */
export const OptionSchema = z.union([text, z.strictObject({ value: text, label: text })]);

const DecisionBase = {
  id: text,
  label: text,
  rules: z.array(text).min(1),
  explanation: text,
  amount: euro.optional(),
};

export const ChoiceDecisionSchema = z.strictObject({
  ...DecisionBase,
  options: z.array(OptionSchema).min(2),
  correct: text,
});

export const AmountDecisionSchema = z.strictObject({
  ...DecisionBase,
  answerType: z.literal('amount'),
  correct: euro,
});

/** One line of an `entscheidungen` Akte: either a choice or an amount to type in. */
export const EDecisionSchema = z.union([AmountDecisionSchema, ChoiceDecisionSchema]);

export const LineRefSchema = z.strictObject({ document: text, line: text });

export const DiscrepancySchema = z.object({
  id: text,
  decision: text,
  a: LineRefSchema,
  b: LineRefSchema,
  explanation: text,
});

export const InquirySchema = z.object({
  decision: text,
  prompt: text,
  options: z.array(z.object({ id: text, label: text, answer: text })).min(2),
  correct: text,
});

export const TaxpayerSchema = z.object({
  name: text,
  job: text.optional(),
  employer: text.optional(),
});

export const RepresentativeSchema = z.object({
  name: text,
  stampVisible: z.boolean(),
});

/** Quarter hours (SPEC 3, Metagame). */
const quarters = z.number().int().min(1);

const FollowUpBase = {
  arrivesOnDay: z.number().int().positive(),
  time: quarters.optional(),
  documents: z.array(DocumentSchema).min(1),
  correctStamp: StampSchema,
};

export const FollowUpSchema = z.object({ ...FollowUpBase, positions: z.array(PositionSchema).min(1) });
export const EFollowUpSchema = z.object({ ...FollowUpBase, decisions: z.array(EDecisionSchema).min(1) });

const CaseBase = {
  id: text,
  story: z.boolean().optional(),
  variantOf: text.optional(),
  taxpayer: TaxpayerSchema,
  representative: RepresentativeSchema.optional(),
  documents: z.array(DocumentSchema).min(1),
  correctStamp: StampSchema,
  time: quarters.optional(),
};

export const WerbungskostenCaseSchema = z.object({
  ...CaseBase,
  type: z.literal('werbungskosten'),
  positions: z.array(PositionSchema).min(1),
  followUp: FollowUpSchema.optional(),
});

export const SteuerpflichtCaseSchema = z.object({
  ...CaseBase,
  type: z.literal('steuerpflicht'),
  decision: DecisionSchema,
  followUp: FollowUpSchema.optional(),
});

export const EntscheidungenCaseSchema = z.object({
  ...CaseBase,
  type: z.literal('entscheidungen'),
  decisions: z.array(EDecisionSchema).min(1),
  discrepancies: z.array(DiscrepancySchema).optional(),
  inquiry: InquirySchema.optional(),
  followUp: EFollowUpSchema.optional(),
});

export const CaseSchema = z.discriminatedUnion('type', [WerbungskostenCaseSchema, SteuerpflichtCaseSchema, EntscheidungenCaseSchema]);

export const TextsSchema = z.object({
  optionLabels: z.record(z.string(), text),
  stampLabels: z.strictObject({ bescheid: text, ergaenzung: text }),
  unnecessaryDelay: text,
  warning: z.object({
    minErrors: z.number().int().positive(),
    from: text,
    text,
  }),
  emptyDay: text,
  /** Required as soon as an Akte has an `inquiry` (checked in the loader). */
  wrongInquiry: text.optional(),
  /** Required as soon as an Akte has `discrepancies` (checked in the loader). */
  missedDiscrepancy: text.optional(),
  falseDiscrepancy: text.optional(),
  /** Display name per tone word of the answers in the Beisl (ab 0.9.0). */
  tones: z.record(z.string(), text).optional(),
});

export const MetaSchema = z.object({
  version: z.string(),
  akt: z.number().int().positive(),
  veranlagungsjahr: z.number().int(),
  hinweis: z.string(),
  /** Month the desk calendar opens with in this act (SPEC 3). */
  kalenderStart: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Monat im Format JJJJ-MM')
    .optional(),
});

/** One screen of the prologue of an act (SPEC 3, Vorspann). */
export const PrologueScreenSchema = z.strictObject({ title: text.optional(), text, provisional });

/** Prologue of an act, with the first day of that act (built by the loader from `prologue` of each file). */
export const ActPrologueSchema = z.strictObject({ act: z.number().int().positive(), firstDay: z.number().int().positive(), screens: z.array(PrologueScreenSchema).min(1) });

// ---------- Metagame (SPEC 3, ab 0.7.0) ----------

export const ClockSchema = z.strictObject({
  start: clockTime,
  leave: clockTime,
  caseTime: quarters,
  followUpTime: quarters,
  ergaenzungTime: z.number().int().min(0),
  /** Ab 0.9.0: an Ergänzungsersuchen on an Akte without open point; without it like `ergaenzungTime`. */
  unnecessaryErgaenzungTime: z.number().int().min(0).optional(),
  /** Ab 0.9.0: start of a day after an evening at home („ausgeschlafen“). */
  startRested: clockTime.optional(),
  /** Ab 0.9.0: extra quarter hours of the first Akte after the fifth Achterl (Kater). */
  hangoverTime: z.number().int().min(0).optional(),
});

export const ClosingSchema = z.strictObject({ text, textOne: text, overtime: text, home: text, provisional });

/**
 * Light curve of an act (SPEC 3, `light`, ab 0.8.0): points `["HH:MM", level]`,
 * level 0 (morning) to 2 (night). Order and count are checked by the loader.
 */
export const LightSchema = z.array(z.tuple([clockTime, z.number().min(0, 'Lichtstufe mindestens 0').max(2, 'Lichtstufe höchstens 2')]));

export const MetagameSchema = z.strictObject({
  clock: ClockSchema,
  light: LightSchema.optional(),
  closing: ClosingSchema,
  home: z.strictObject({ lateNote: NoteEventSchema.optional() }).optional(),
  /** Ab 0.9.0: the Beisl of the act (SPEC 3, `beisl`). */
  beisl: z
    .strictObject({
      commute: z.number().int().min(0),
      slots: z.array(clockTime).min(1),
      close: clockTime,
      phases: z.array(z.strictObject({ from: clockTime, label: text })).min(1),
      glasses: z.number().int().min(1),
      fifth: z
        .strictObject({
          from: text,
          text,
          accept: z.strictObject({ tone: text, text }),
          decline: z.strictObject({ tone: text, text }),
          provisional,
        })
        .optional(),
      newspaper: text,
      provisional,
    })
    .optional(),
});

/** Metagame of one act file with the days it applies to; filled by the loader. */
export const ActMetagameSchema = z.strictObject({ act: z.number().int(), days: z.array(z.number().int().positive()), metagame: MetagameSchema });

export const ContentSchema = z.object({
  meta: MetaSchema,
  /** `metagame` of a single act file (SPEC 3). The loader turns it into `metagames`. */
  metagame: MetagameSchema.optional(),
  /** Metagame of all acts; filled by the loader. */
  metagames: z.array(ActMetagameSchema).optional(),
  /** `prologue` of a single act file (SPEC 3). The loader turns it into `prologues`. */
  prologue: z.array(PrologueScreenSchema).min(1).optional(),
  /** Prologues of all acts; filled by the loader. */
  prologues: z.array(ActPrologueSchema).optional(),
  texts: TextsSchema,
  /** Figures and hunches of all files (SPEC 3, ab 0.9.0). */
  figures: z.array(FigureSchema).optional(),
  hunches: z.array(HunchSchema).optional(),
  rules: z.array(RuleSchema).min(1),
  days: z.array(DaySchema).min(1),
  cases: z.array(CaseSchema).min(1),
});

// ---------- content/kalender.json (SPEC 3, Tischkalender) ----------

const holidayName = z.string().trim().min(1, 'Name ist leer');

/** Days per month in a leap year, so 02-29 is a valid fixed date. */
const MAX_DAY = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const MonthDay = z
  .string()
  .regex(/^\d{2}-\d{2}$/, 'Datum im Format MM-TT')
  .refine((s) => {
    const [m, d] = s.split('-').map(Number) as [number, number];
    return m >= 1 && m <= 12 && d >= 1 && d <= MAX_DAY[m - 1]!;
  }, 'kein gültiges Datum (Monat 1 bis 12, Tag im Monat)');

export const CalendarSchema = z.object({
  meta: z.object({ version: z.string(), quelle: z.string(), hinweis: z.string() }),
  holidays: z.object({
    fixed: z.array(z.strictObject({ date: MonthDay, name: holidayName })),
    easter: z.array(z.strictObject({ offset: z.number().int(), name: holidayName })),
  }),
});

export type CalendarContent = z.infer<typeof CalendarSchema>;
