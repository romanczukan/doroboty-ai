import { z } from "zod";
import marketplace from "./data/marketplace.json" with { type: "json" };
import people from "./data/people.json" with { type: "json" };
import type { JobWithCompany } from "@/features/jobs/types";
import {
  currentWarsawDate,
  nextStepSchema,
  nextStepInputSchema,
  nextStepUpdateSchema,
  sameNextStep,
  validateCompletionDate,
  type NextStep,
} from "./next-steps";

const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
const shortText = z.string().trim().min(1).max(200);
const text = z.string().trim().max(12000);
export const MIN_APPLICATION_ANSWER_LENGTH = 20;
const companySchema = z.object({
  id,
  slug: id,
  name: shortText,
  summary: text,
  description: text,
  websiteUrl: z.string().max(500),
  location: shortText,
  sizeLabel: shortText,
  logoUrl: z
    .string()
    .regex(/^\/(?!\/)/)
    .optional(),
});
export const jobSchema = z
  .object({
    id,
    slug: id,
    companyId: id,
    title: shortText,
    summary: text.min(10),
    description: text.min(30),
    category: z.enum(["build", "apply", "lead"]),
    function: z.enum(["product", "engineering", "data", "design", "marketing", "operations"]),
    remoteStatus: z.enum(["onsite", "hybrid", "remote"]),
    locations: z.array(shortText).min(1).max(10),
    coordinates: z
      .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
      .optional(),
    seniority: z.enum(["junior", "mid", "senior", "lead"]),
    contract: z.enum(["employment", "b2b", "mandate"]),
    salaryMin: z.number().nonnegative().optional(),
    salaryMax: z.number().nonnegative().optional(),
    salaryCurrency: z.enum(["PLN", "EUR"]).optional(),
    salaryPeriod: z.enum(["month", "year"]).optional(),
    salaryKind: z.enum(["gross", "net"]).optional(),
    publicationStatus: z.enum(["draft", "review", "published", "hidden", "expired", "archived"]),
    publishedAt: z.iso.datetime(),
    expiryAt: z.iso.datetime(),
    verificationStatus: z.enum(["unverified", "editorial", "employer_verified"]),
    sourceBrief: text.optional(),
    generatedDescription: text.optional(),
  })
  .refine(
    (job) =>
      job.salaryMin === undefined || job.salaryMax === undefined || job.salaryMin <= job.salaryMax,
    { path: ["salaryMax"], message: "Salary maximum must not be below minimum" },
  );
export const profileSchema = z.object({
  name: shortText,
  headline: shortText,
  bio: text,
  location: shortText,
});
const personSchema = profileSchema.extend({
  id,
  role: z.enum(["candidate", "employer", "operator"]),
  companyId: id.optional(),
  cv: text,
  exampleScore: z.number().int().min(0).max(100),
  exampleSummary: text,
});
/** Intermediate stages are historical only; new processes go straight to a terminal decision. */
export const stages = ["submitted", "rejected", "withdrawn", "hired"] as const;
export type Stage = (typeof stages)[number];
export const legacyStages = [
  "reviewed",
  "interview_invited",
  "first_conversation_held",
  "continued",
] as const;
export type LegacyStage = (typeof legacyStages)[number];
export const historyStages = [
  "submitted",
  ...legacyStages,
  "rejected",
  "withdrawn",
  "hired",
] as const;
export type HistoryStage = (typeof historyStages)[number];
export const stageLabels: Record<Stage, string> = {
  submitted: "Aplikacja wysłana",
  rejected: "Proces zakończony",
  withdrawn: "Wycofana",
  hired: "Zatrudnienie",
};
export const legacyStageLabels: Record<LegacyStage, string> = {
  reviewed: "W przeglądzie",
  interview_invited: "Zaproszenie na rozmowę",
  first_conversation_held: "Pierwsza rozmowa odbyta",
  continued: "Kolejny etap",
};
export const historyStageLabels: Record<HistoryStage, string> = {
  ...stageLabels,
  ...legacyStageLabels,
};
export function isLegacyStage(value: string): value is LegacyStage {
  return (legacyStages as readonly string[]).includes(value);
}
export const nextStages: Record<Stage, Stage[]> = {
  submitted: ["hired", "rejected"],
  rejected: [],
  withdrawn: [],
  hired: [],
};
export const rejectionReasonKinds = ["candidate_rejected", "process_unavailable", "other"] as const;
export type RejectionReasonKind = (typeof rejectionReasonKinds)[number];
export const rejectionReasonMaxLength = 50;
export const rejectionReasonLabels: Record<RejectionReasonKind, string> = {
  candidate_rejected: "Kandydatura odrzucona",
  process_unavailable: "Brak możliwości kontynuowania rekrutacji",
  other: "Inne",
};
export const rejectionReasonOptions = rejectionReasonKinds.map((kind) => ({
  value: kind,
  label: rejectionReasonLabels[kind],
}));
export const rejectionReasonSchema = z
  .object({
    kind: z.enum(rejectionReasonKinds),
    text: z
      .string()
      .trim()
      .max(
        rejectionReasonMaxLength,
        `Powód może mieć maksymalnie ${rejectionReasonMaxLength} znaków.`,
      )
      .default(""),
  })
  .superRefine((reason, ctx) => {
    if (reason.kind === "other" && !reason.text)
      ctx.addIssue({
        code: "custom",
        path: ["text"],
        message: "Wpisz własny powód zakończenia.",
      });
  })
  .transform((reason) => ({
    ...reason,
    text: reason.kind === "other" ? reason.text : "",
  }));
export type RejectionReason = z.infer<typeof rejectionReasonSchema>;
export function rejectionReasonLabel(reason: RejectionReason) {
  return reason.kind === "other" ? `Inne: ${reason.text}` : rejectionReasonLabels[reason.kind];
}
export const feedbackMaxLength = 1000;
export const feedbackMessageMaxLength = 300;
const feedbackTextSchema = z
  .string()
  .trim()
  .min(1, "Wpisz treść feedbacku.")
  .max(feedbackMaxLength, `Feedback może mieć maksymalnie ${feedbackMaxLength} znaków.`);
const feedbackMessageSchema = z
  .string()
  .trim()
  .max(
    feedbackMessageMaxLength,
    `Wiadomość może mieć maksymalnie ${feedbackMessageMaxLength} znaków.`,
  );
export const feedbackSchema = z
  .object({
    requestedAt: z.iso.datetime().nullable().default(null),
    requestMessage: feedbackMessageSchema.default(""),
    providedAt: z.iso.datetime().nullable().default(null),
    text: z.string().trim().max(feedbackMaxLength).default(""),
  })
  .superRefine((feedback, ctx) => {
    const issue = (path: "requestMessage" | "providedAt" | "text", message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (feedback.providedAt !== null && !feedback.text) issue("text", "Wpisz treść feedbacku.");
    if (feedback.providedAt === null && feedback.text)
      issue("text", "Feedback bez daty wystawienia.");
    if (feedback.requestedAt === null && feedback.requestMessage)
      issue("requestMessage", "Wiadomość wymaga prośby o feedback.");
    if (feedback.requestedAt && feedback.providedAt && feedback.providedAt < feedback.requestedAt)
      issue("providedAt", "Feedback nie może być wystawiony przed prośbą.");
  });
export type Feedback = z.infer<typeof feedbackSchema>;
const applicationSchema = z.object({
  id,
  candidateId: id,
  jobId: id,
  companyId: id,
  jobTitle: shortText,
  candidateName: shortText,
  cv: text.min(20),
  answer: text.min(MIN_APPLICATION_ANSWER_LENGTH),
  availability: z.string().trim().max(300).default(""),
  sourceNotes: text,
  generatedAnswer: text,
  score: z.number().int().min(0).max(100),
  summary: text,
  stage: z.enum(stages),
  nextStep: nextStepSchema.nullable().default(null),
  nextStepUpdates: z.array(nextStepUpdateSchema).max(300).default([]),
  feedback: feedbackSchema.nullable().default(null),
  events: z
    .array(
      z.object({
        stage: z.enum(historyStages),
        at: z.iso.datetime(),
        note: text,
        closeReason: rejectionReasonSchema.nullable().default(null),
      }),
    )
    .min(1)
    .max(30),
});
const draftSchema = z.object({
  candidateId: id,
  jobId: id,
  notes: text,
  generated: text,
  answer: text,
});
export const stateSchema = z
  .object({
    version: z.literal(1),
    activePersonId: id.nullable(),
    companies: z.array(companySchema).min(1).max(200),
    jobs: z.array(jobSchema).min(1).max(1000),
    people: z.array(personSchema).min(1).max(100),
    applications: z.array(applicationSchema).max(2000),
    saved: z.array(z.object({ candidateId: id, jobId: id })).max(5000),
    drafts: z.array(draftSchema).max(1000),
  })
  .superRefine((s, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    for (const list of [s.companies, s.jobs, s.people, s.applications]) {
      if (new Set(list.map((x) => x.id)).size !== list.length) problem("Duplicate identifiers");
    }
    if (
      new Set(s.jobs.map((x) => x.slug)).size !== s.jobs.length ||
      new Set(s.companies.map((x) => x.slug)).size !== s.companies.length
    )
      problem("Duplicate slugs");
    const companyIds = new Set(s.companies.map((x) => x.id));
    const jobs = new Map(s.jobs.map((x) => [x.id, x]));
    const candidates = new Set(s.people.filter((x) => x.role === "candidate").map((x) => x.id));
    if (s.activePersonId !== null && !s.people.some((x) => x.id === s.activePersonId))
      problem("Unknown active person");
    for (const p of s.people)
      if (p.role === "employer" && (!p.companyId || !companyIds.has(p.companyId)))
        problem("Unknown employer company");
    for (const j of s.jobs) if (!companyIds.has(j.companyId)) problem("Unknown job company");
    const keys = new Set<string>();
    for (const a of s.applications) {
      const key = `${a.candidateId}:${a.jobId}`;
      if (
        !candidates.has(a.candidateId) ||
        jobs.get(a.jobId)?.companyId !== a.companyId ||
        keys.has(key)
      )
        problem("Invalid application reference");
      keys.add(key);
      const lastEvent = a.events.at(-1);
      const migratedHistory =
        a.stage === "submitted" && lastEvent !== undefined && isLegacyStage(lastEvent.stage);
      if (a.events[0]?.stage !== "submitted" || (lastEvent?.stage !== a.stage && !migratedHistory))
        problem("Invalid application history");
      if (["withdrawn", "rejected", "hired"].includes(a.stage) && a.nextStep)
        problem("Terminal application has an active next step");
      let previousStep: NextStep | null = null;
      let previousAt = a.events[0]?.at ?? "";
      for (const update of a.nextStepUpdates) {
        if (update.at < previousAt || !sameNextStep(update.before, previousStep))
          problem("Invalid next step history");
        if ((update.reason === "updated") !== (update.after !== null))
          problem("Invalid next step update");
        if (update.reason !== "updated" && update.before === null)
          problem("Cannot close an absent next step");
        if (
          update.completedOn !== null &&
          (update.reason !== "completed" || update.completedOn > currentWarsawDate(update.at))
        )
          problem("Invalid completion date");
        previousStep = update.after;
        previousAt = update.at;
      }
      if (!sameNextStep(a.nextStep, previousStep)) problem("Next step differs from history");
      for (const event of a.events)
        if (event.closeReason !== null && event.stage !== "rejected")
          problem("Invalid close reason");
      if (a.feedback && a.stage !== "rejected") problem("Feedback requires a rejected application");
      if (a.feedback?.requestedAt || a.feedback?.providedAt) {
        const rejectedAt = a.events.find((event) => event.stage === "rejected")?.at;
        if (!rejectedAt) problem("Feedback requires a rejection event");
        else {
          if (a.feedback.requestedAt && a.feedback.requestedAt < rejectedAt)
            problem("Feedback request cannot precede rejection");
          if (a.feedback.providedAt && a.feedback.providedAt < rejectedAt)
            problem("Feedback cannot precede rejection");
        }
      }
      for (let i = 1; i < a.events.length; i++) {
        const before = a.events[i - 1];
        const after = a.events[i];
        if (after.at < before.at) problem("Invalid event order");
        // Imported legacy stages stay visible in history but are not re-validated against the new graph.
        if (isLegacyStage(before.stage) || isLegacyStage(after.stage)) continue;
        if (!(
          nextStages[before.stage].includes(after.stage) ||
          (after.stage === "withdrawn" &&
            !["hired", "rejected", "withdrawn"].includes(before.stage))
        ))
          problem("Invalid stage transition");
      }
    }
    for (const list of [s.saved, s.drafts]) {
      const pairs = new Set<string>();
      for (const item of list) {
        const key = `${item.candidateId}:${item.jobId}`;
        if (!candidates.has(item.candidateId) || !jobs.has(item.jobId) || pairs.has(key))
          problem("Invalid candidate/job reference");
        pairs.add(key);
      }
    }
  });
export type State = z.infer<typeof stateSchema>;
export type Person = State["people"][number];
export type Application = State["applications"][number];
export type ApplicationStatus = "submitted" | "in_progress" | "rejected" | "withdrawn" | "hired";
export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  submitted: stageLabels.submitted,
  in_progress: "W procesie",
  rejected: stageLabels.rejected,
  withdrawn: stageLabels.withdrawn,
  hired: stageLabels.hired,
};
/**
 * "W procesie" is derived from activity. Planning or completing a next step starts the process,
 * and migrated intermediate-stage history counts as started activity.
 */
export function applicationStatus(
  application: Pick<Application, "stage" | "events" | "nextStepUpdates">,
): ApplicationStatus {
  if (application.stage !== "submitted") return application.stage;
  if (
    application.nextStepUpdates.length > 0 ||
    application.events.some((event) => isLegacyStage(event.stage))
  )
    return "in_progress";
  return "submitted";
}
export type Action =
  | { type: "select_person"; id: string | null }
  | { type: "profile"; value: z.infer<typeof profileSchema> }
  | {
      type: "availability";
      applicationId: string;
      value: string;
      shareAcrossApplications: boolean;
    }
  | { type: "toggle_saved"; jobId: string }
  | { type: "draft"; jobId: string; notes: string; generated: string; answer: string }
  | {
      type: "submit";
      jobId: string;
      notes: string;
      generated: string;
      answer: string;
      consent: boolean;
    }
  | {
      type: "stage";
      applicationId: string;
      stage: Stage;
      note: string;
      closeReason?: RejectionReason;
      feedback?: string;
    }
  | { type: "next_step"; applicationId: string; step: NextStep; comment: string }
  | { type: "complete_step"; applicationId: string; completedOn: string }
  | { type: "request_feedback"; applicationId: string; message: string }
  | { type: "provide_feedback"; applicationId: string; text: string }
  | { type: "withdraw"; applicationId: string }
  | { type: "publish"; job: z.infer<typeof jobSchema> }
  | { type: "company"; name: string; description: string };

export function initialState(): State {
  const state = stateSchema.parse({
    version: 1,
    activePersonId: null,
    ...marketplace,
    people,
    applications: [],
    saved: [],
    drafts: [],
  });
  const bob = state.people.find((x) => x.id === "candidate-marek")!;
  const job = state.jobs[0];
  state.applications.push({
    id: "application-example",
    candidateId: bob.id,
    jobId: job.id,
    companyId: job.companyId,
    jobTitle: job.title,
    candidateName: bob.name,
    cv: bob.cv,
    answer:
      "Pracowałem nad automatyzacją obsługi zgłoszeń. Poprowadziłem badania z użytkownikami i wdrożenie, które skróciło czas odpowiedzi o 25%. Chętnie opowiem o decyzjach i ograniczeniach tego projektu.",
    availability: "",
    sourceNotes: "",
    generatedAnswer: "",
    score: bob.exampleScore,
    summary: bob.exampleSummary,
    stage: "submitted",
    nextStep: null,
    nextStepUpdates: [],
    feedback: null,
    events: [{ stage: "submitted", at: "2026-11-02T09:00:00.000Z", note: "", closeReason: null }],
  });
  return stateSchema.parse(state);
}
export function publishedJobs(state: State): JobWithCompany[] {
  return state.jobs
    .filter((x) => x.publicationStatus === "published")
    .map((job) => ({ ...job, company: state.companies.find((x) => x.id === job.companyId)! }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export function currentPerson(state: State) {
  return state.people.find((x) => x.id === state.activePersonId);
}
export function transition(
  state: State,
  action: Action,
  now = new Date().toISOString(),
  newId: string = crypto.randomUUID(),
): State {
  const s = structuredClone(state);
  const person = currentPerson(s);
  const fail = (message: string): never => {
    throw new Error(message);
  };
  const candidate = () => {
    if (person?.role !== "candidate") return fail("Wybierz profil kandydata.");
    return person;
  };
  const employer = () => {
    if (person?.role !== "employer") return fail("Wybierz profil pracodawcy.");
    return person;
  };
  if (action.type === "select_person") {
    if (action.id !== null && !s.people.some((x) => x.id === action.id))
      fail("Nie znaleziono osoby.");
    s.activePersonId = action.id;
  } else if (action.type === "profile")
    Object.assign(candidate(), profileSchema.parse(action.value));
  else if (action.type === "availability") {
    const p = candidate();
    const application = s.applications.find(
      (item) => item.id === action.applicationId && item.candidateId === p.id,
    );
    if (!application) return fail("Nie znaleziono aplikacji.");
    const availability = z.string().trim().max(300).parse(action.value);
    for (const item of s.applications) {
      if (
        item.id === application.id ||
        (action.shareAcrossApplications && item.candidateId === p.id)
      )
        item.availability = availability;
    }
  } else if (action.type === "toggle_saved") {
    const p = candidate();
    if (!s.jobs.some((x) => x.id === action.jobId)) fail("Nie znaleziono oferty.");
    const index = s.saved.findIndex((x) => x.candidateId === p.id && x.jobId === action.jobId);
    if (index >= 0) s.saved.splice(index, 1);
    else s.saved.push({ candidateId: p.id, jobId: action.jobId });
  } else if (action.type === "draft") {
    const p = candidate();
    const draft = draftSchema.parse({ candidateId: p.id, ...action });
    s.drafts = s.drafts.filter((x) => !(x.candidateId === p.id && x.jobId === action.jobId));
    s.drafts.push(draft);
  } else if (action.type === "submit") {
    const p = candidate();
    const job = s.jobs.find((x) => x.id === action.jobId && x.publicationStatus === "published");
    if (!job) return fail("Oferta nie jest dostępna.");
    if (!action.consent) fail("Zatwierdź treść i zgodę na przesłanie aplikacji.");
    if (s.applications.some((x) => x.candidateId === p.id && x.jobId === job.id))
      fail("Aplikacja na tę ofertę została już wysłana.");
    s.applications.push(
      applicationSchema.parse({
        id: newId,
        candidateId: p.id,
        jobId: job.id,
        companyId: job.companyId,
        jobTitle: job.title,
        candidateName: p.name,
        cv: p.cv,
        answer: action.answer,
        sourceNotes: action.notes,
        generatedAnswer: action.generated,
        score: p.exampleScore,
        summary: p.exampleSummary,
        stage: "submitted",
        events: [{ stage: "submitted", at: now, note: "" }],
      }),
    );
    s.drafts = s.drafts.filter((x) => !(x.candidateId === p.id && x.jobId === job.id));
  } else if (action.type === "next_step") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      return fail("Nie można zmienić ustaleń tej aplikacji.");
    if (["withdrawn", "rejected", "hired"].includes(application.stage))
      fail("Ten proces został zakończony.");
    const { step, comment } = nextStepInputSchema.parse(action);
    if (sameNextStep(application.nextStep, step) && !comment) return s;
    application.nextStepUpdates.push({
      at: now,
      before: application.nextStep,
      after: step,
      reason: "updated",
      comment,
      completedOn: null,
    });
    application.nextStep = step;
  } else if (action.type === "complete_step") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      return fail("Nie można zrealizować tego kroku.");
    if (["withdrawn", "rejected", "hired"].includes(application.stage))
      fail("Ten proces został zakończony.");
    if (!application.nextStep) fail("Nie ma zaplanowanego kroku do zrealizowania.");
    const problem = validateCompletionDate(action.completedOn, new Date(now));
    if (problem) fail(problem);
    application.nextStepUpdates.push({
      at: now,
      before: application.nextStep,
      after: null,
      reason: "completed",
      comment: "",
      completedOn: action.completedOn,
    });
    application.nextStep = null;
  } else if (action.type === "request_feedback") {
    const p = candidate();
    const application = s.applications.find(
      (item) => item.id === action.applicationId && item.candidateId === p.id,
    );
    if (!application) return fail("Nie znaleziono aplikacji.");
    if (application.stage !== "rejected")
      fail("O feedback można poprosić tylko po odrzuceniu aplikacji.");
    if (application.feedback?.providedAt) fail("Feedback został już wystawiony.");
    if (application.feedback?.requestedAt) return s;
    application.feedback = feedbackSchema.parse({
      requestedAt: now,
      requestMessage: action.message,
      providedAt: null,
      text: "",
    });
  } else if (action.type === "provide_feedback") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      return fail("Nie można wystawić feedbacku dla tej aplikacji.");
    if (application.stage !== "rejected")
      fail("Feedback można wystawić tylko po odrzuceniu aplikacji.");
    if (application.feedback?.providedAt) fail("Feedback został już wystawiony.");
    const text = feedbackTextSchema.parse(action.text);
    application.feedback = feedbackSchema.parse({
      requestedAt: application.feedback?.requestedAt ?? null,
      requestMessage: application.feedback?.requestMessage ?? "",
      providedAt: now,
      text,
    });
  } else if (action.type === "stage" || action.type === "withdraw") {
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application) return fail("Nie znaleziono aplikacji.");
    const stage = action.type === "withdraw" ? "withdrawn" : action.stage;
    if (action.type === "withdraw") {
      const p = candidate();
      if (
        application.candidateId !== p.id ||
        ["hired", "rejected", "withdrawn"].includes(application.stage)
      )
        fail("Nie można wycofać tej aplikacji.");
    } else {
      const p = employer();
      if (application.companyId !== p.companyId || !nextStages[application.stage].includes(stage))
        fail("Ta zmiana etapu nie jest dostępna.");
    }
    const closeReason =
      action.type === "stage" && stage === "rejected"
        ? rejectionReasonSchema.parse(action.closeReason)
        : null;
    const feedback =
      action.type === "stage" && stage === "rejected" && action.feedback?.trim()
        ? feedbackTextSchema.parse(action.feedback)
        : "";
    application.stage = stage;
    application.events.push({
      stage,
      at: now,
      note: action.type === "stage" ? action.note : "",
      closeReason,
    });
    if (feedback)
      application.feedback = feedbackSchema.parse({
        requestedAt: null,
        requestMessage: "",
        providedAt: now,
        text: feedback,
      });
    if (application.nextStep) {
      application.nextStepUpdates.push({
        at: now,
        before: application.nextStep,
        after: null,
        reason: "closed",
        comment: "",
        completedOn: null,
      });
      application.nextStep = null;
    }
  } else if (action.type === "publish") {
    const p = employer();
    const job = jobSchema.parse(action.job);
    if (job.companyId !== p.companyId) fail("Wybierz ofertę własnej firmy.");
    const index = s.jobs.findIndex((x) => x.id === job.id);
    if (index >= 0) {
      if (s.jobs[index].companyId !== p.companyId) fail("Nie można zmienić tej oferty.");
      s.jobs[index] = job;
    } else s.jobs.unshift(job);
  } else if (action.type === "company") {
    const p = employer();
    Object.assign(
      s.companies.find((x) => x.id === p.companyId)!,
      { name: shortText.parse(action.name), description: text.parse(action.description) },
    );
  }
  return stateSchema.parse(s);
}
