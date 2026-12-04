import { z } from "zod";

export const publicCommentSchema = z.string().trim().max(2000);
export const nextStepKinds = ["contact", "interview", "feedback", "technical"] as const;
export const nextStepLabels = {
  contact: "Próba kontaktu",
  interview: "Pierwsza rozmowa",
  feedback: "Przekazanie feedbacku",
  technical: "Ewaluacja techniczna",
};
const customNextStepLabelSchema = z.string().trim().min(1).max(100);
export const nextStepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("contact"), scheduledFor: z.iso.datetime().nullable() }),
  z.object({ kind: z.literal("interview"), scheduledFor: z.iso.datetime().nullable() }),
  z.object({ kind: z.literal("technical"), scheduledFor: z.iso.datetime().nullable() }),
  z.object({ kind: z.literal("feedback"), scheduledFor: z.iso.date().nullable() }),
  z.object({
    kind: z.literal("custom"),
    label: customNextStepLabelSchema,
    scheduledFor: z.iso.datetime().nullable(),
  }),
]);
export type NextStep = z.infer<typeof nextStepSchema>;
export const nextStepInputSchema = z.object({
  step: nextStepSchema,
  comment: publicCommentSchema,
});
export const nextStepUpdateSchema = z.object({
  at: z.iso.datetime(),
  before: nextStepSchema.nullable(),
  after: nextStepSchema.nullable(),
  reason: z.enum(["updated", "completed", "closed"]),
  comment: publicCommentSchema,
  completedOn: z.iso.date().nullable().default(null),
});
export type NextStepUpdate = z.infer<typeof nextStepUpdateSchema>;

const wallFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Meeting date and time inputs are Polish wall time, independent of the device zone. */
export function meetingInputFromInstant(instant: string) {
  const parts = Object.fromEntries(
    wallFormat.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]),
  );
  return `${parts.year.padStart(4, "0")}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function meetingInputToInstant(input: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(input) ||
    !z.iso.date().safeParse(input.slice(0, 10)).success
  )
    throw new Error("Podaj poprawną datę i godzinę spotkania.");
  const wall = Date.parse(`${input}:00.000Z`);
  const offsets = new Set(
    [-12, 12].map((hours) => {
      const sample = wall + hours * 3_600_000;
      return Date.parse(`${meetingInputFromInstant(new Date(sample).toISOString())}:00Z`) - sample;
    }),
  );
  const candidates = [...offsets]
    .map((offset) => new Date(wall - offset).toISOString())
    .filter((instant) => meetingInputFromInstant(instant) === input);
  if (candidates.length !== 1)
    throw new Error(
      "Ta godzina jest niejednoznaczna lub nie istnieje z powodu zmiany czasu w Polsce. Wybierz inną godzinę.",
    );
  return candidates[0];
}

export function formatNextStepDate(step: NextStep) {
  if (!step.scheduledFor) return "Termin nie został jeszcze ustalony.";
  const feedback = step.kind === "feedback";
  const formatted = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(!feedback ? { hour: "2-digit" as const, minute: "2-digit" as const } : {}),
  }).format(new Date(feedback ? `${step.scheduledFor}T12:00:00Z` : step.scheduledFor));
  return feedback ? `Do ${formatted}` : formatted;
}

export function nextStepLabel(step: NextStep) {
  return step.kind === "custom" ? step.label : nextStepLabels[step.kind];
}

const dateOnlyFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const calendarDateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar date in Poland, independent of the device time zone. */
export function currentWarsawDate(instant: string | Date = new Date()) {
  return calendarDateFormat.format(typeof instant === "string" ? new Date(instant) : instant);
}

export function validateCompletionDate(value: string, now: Date = new Date()) {
  if (!z.iso.date().safeParse(value).success) return "Podaj poprawną datę realizacji.";
  if (value > currentWarsawDate(now)) return "Data realizacji nie może być w przyszłości.";
  return "";
}

export function formatCompletedOn(value: string) {
  return dateOnlyFormat.format(new Date(`${value}T12:00:00.000Z`));
}

export function sameNextStep(a: NextStep | null, b: NextStep | null) {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind || a.scheduledFor !== b.scheduledFor) return false;
  return a.kind !== "custom" || b.kind !== "custom" || a.label === b.label;
}
