import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { initialState, type Application, type State } from "../../src/features/prototype/model";
import { STORAGE_KEY } from "../../src/features/prototype/storage";
import {
  currentWarsawDate,
  type NextStep,
  type NextStepUpdate,
} from "../../src/features/prototype/next-steps";

const DAY = 86_400_000;

function iso(now: number, days: number) {
  return new Date(now + days * DAY).toISOString();
}

function warsawDate(now: number, days: number) {
  return currentWarsawDate(new Date(now + days * DAY));
}

function update(
  at: string,
  before: NextStep | null,
  after: NextStep | null,
  reason: NextStepUpdate["reason"],
  completedOn: string | null = null,
): NextStepUpdate {
  return { at, before, after, reason, comment: "", completedOn };
}

function seedState(): State {
  const state = initialState();
  const now = Date.now();
  const base = state.applications[0];
  const productJob = state.jobs[0];
  const opsJob = state.jobs[3];
  const extraJobs = [
    ["overview-job-research", "AI Research Lead"],
    ["overview-job-data", "AI Data Analyst"],
    ["overview-job-platform", "AI Platform Engineer"],
    ["overview-job-support", "AI Support Specialist"],
    ["overview-job-quality", "AI Quality Lead"],
  ] as const;
  for (const [id, title] of extraJobs) state.jobs.push({ ...productJob, id, slug: id, title });

  const application = (
    id: string,
    candidateId: string,
    candidateName: string,
    jobId: string,
    jobTitle: string,
    lastActivity: number,
    overrides: Partial<Application> = {},
  ): Application => ({
    ...base,
    id,
    candidateId,
    candidateName,
    jobId,
    jobTitle,
    stage: "submitted",
    nextStep: null,
    nextStepUpdates: [],
    events: [
      { stage: "submitted", at: iso(now, -50), note: "", closeReason: null },
      { stage: "reviewed", at: iso(now, lastActivity), note: "", closeReason: null },
    ],
    ...overrides,
  });

  const completedStep: NextStep = {
    kind: "interview",
    scheduledFor: iso(now, -45),
  };
  const dataJobId = "overview-job-data";

  state.activePersonId = "employer-brightlabs";
  state.applications = [
    application(
      "overview-pending-old",
      "candidate-marek",
      "Marek Nowak",
      productJob.id,
      productJob.title,
      -40,
    ),
    application(
      "overview-pending-undated",
      "candidate-anna",
      "Anna Kowalska",
      productJob.id,
      productJob.title,
      -45,
      {
        nextStep: { kind: "interview", scheduledFor: null },
        nextStepUpdates: [
          update(iso(now, -39), null, { kind: "interview", scheduledFor: null }, "updated"),
        ],
      },
    ),
    application(
      "overview-pending-ops",
      "candidate-marek",
      "Marek Nowak",
      opsJob.id,
      opsJob.title,
      -38,
    ),
    application(
      "overview-completed",
      "candidate-anna",
      "Anna Kowalska",
      opsJob.id,
      opsJob.title,
      -45,
      {
        nextStepUpdates: [
          update(iso(now, -45), null, completedStep, "updated"),
          update(iso(now, -37), completedStep, null, "completed", warsawDate(now, -40)),
        ],
      },
    ),
    application(
      "overview-pending-research",
      "candidate-anna",
      "Anna Kowalska",
      "overview-job-research",
      "AI Research Lead",
      -36,
    ),
    application(
      "overview-pending-custom",
      "candidate-marek",
      "Marek Nowak",
      "overview-job-research",
      "AI Research Lead",
      -45,
      {
        nextStep: { kind: "custom", label: "Zadanie rekrutacyjne", scheduledFor: null },
        nextStepUpdates: [
          update(
            iso(now, -35),
            null,
            { kind: "custom", label: "Zadanie rekrutacyjne", scheduledFor: null },
            "updated",
          ),
        ],
      },
    ),
    application(
      "overview-event-upcoming",
      "candidate-anna",
      "Anna Kowalska",
      dataJobId,
      "AI Data Analyst",
      -45,
      {
        nextStep: { kind: "interview", scheduledFor: iso(now, 3) },
        nextStepUpdates: [
          update(iso(now, -10), null, { kind: "interview", scheduledFor: iso(now, 3) }, "updated"),
        ],
      },
    ),
    application(
      "overview-event-feedback",
      "candidate-marek",
      "Marek Nowak",
      dataJobId,
      "AI Data Analyst",
      -45,
      {
        nextStep: { kind: "feedback", scheduledFor: warsawDate(now, 5) },
        nextStepUpdates: [
          update(
            iso(now, -10),
            null,
            { kind: "feedback", scheduledFor: warsawDate(now, 5) },
            "updated",
          ),
        ],
      },
    ),
    application(
      "overview-event-overdue",
      "candidate-anna",
      "Anna Kowalska",
      "overview-job-platform",
      "AI Platform Engineer",
      -45,
      {
        nextStep: { kind: "interview", scheduledFor: iso(now, -2) },
        nextStepUpdates: [
          update(iso(now, -10), null, { kind: "interview", scheduledFor: iso(now, -2) }, "updated"),
        ],
      },
    ),
    application(
      "overview-terminal",
      "candidate-marek",
      "Marek Nowak",
      "overview-job-support",
      "AI Support Specialist",
      -40,
      {
        stage: "withdrawn",
        events: [
          { stage: "submitted", at: iso(now, -50), note: "", closeReason: null },
          { stage: "withdrawn", at: iso(now, -30), note: "", closeReason: null },
        ],
      },
    ),
    application(
      "overview-feedback-requested",
      "candidate-marek",
      "Marek Nowak",
      "overview-job-quality",
      "AI Quality Lead",
      -40,
      {
        stage: "rejected",
        feedback: {
          requestedAt: iso(now, -2),
          requestMessage: "Proszę o wskazówki.",
          providedAt: null,
          text: "",
        },
        events: [
          { stage: "submitted", at: iso(now, -50), note: "", closeReason: null },
          {
            stage: "rejected",
            at: iso(now, -5),
            note: "",
            closeReason: { kind: "candidate_rejected", text: "" },
          },
        ],
      },
    ),
    application(
      "overview-feedback-missing",
      "candidate-anna",
      "Anna Kowalska",
      "overview-job-quality",
      "AI Quality Lead",
      -40,
      {
        stage: "rejected",
        events: [
          { stage: "submitted", at: iso(now, -50), note: "", closeReason: null },
          {
            stage: "rejected",
            at: iso(now, -7),
            note: "",
            closeReason: { kind: "process_unavailable", text: "" },
          },
        ],
      },
    ),
  ];
  return state;
}

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
}

test("recruiter sees pending actions and upcoming events above the candidate search", async ({
  page,
}) => {
  const state = seedState();
  await page.goto("/");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: STORAGE_KEY,
    raw: JSON.stringify(state),
  });
  await page.goto("/#/app/kandydaci");
  await page.reload();

  const overview = page.getByRole("region", { name: "Podsumowanie kolejnych kroków" });
  await expect(overview).toBeVisible();
  const pending = overview.getByRole("region", { name: "Oczekujące", exact: true });
  const events = overview.getByRole("region", { name: "Najbliższe wydarzenia", exact: true });
  await expect(pending.getByRole("heading", { name: "Oczekujące 6" })).toBeVisible();
  await expect(events.getByRole("heading", { name: "Najbliższe wydarzenia 3" })).toBeVisible();

  const pendingItems = pending.getByRole("listitem");
  await expect(pendingItems).toHaveCount(5);
  await expect(pendingItems.nth(0)).toContainText("AI Product Manager");
  await expect(pendingItems.nth(0)).toContainText("Ustal krok i termin");
  await expect(pendingItems.nth(1)).toContainText("Pierwsza rozmowa");
  await expect(pendingItems.nth(1)).toContainText("Brak terminu");
  await expect(pendingItems.nth(3)).toContainText("Zrealizowano");
  await expect(pendingItems.nth(3)).toContainText("ustal kolejny krok");
  await expect(pendingItems.nth(4)).toContainText("AI Research Lead");

  await pending.getByRole("button", { name: "Pokaż wszystkie (6)" }).click();
  await expect(pendingItems).toHaveCount(6);
  await expect(pendingItems.nth(5)).toContainText("Zadanie rekrutacyjne");
  await pending.getByRole("button", { name: "Zwiń listę" }).click();
  await expect(pendingItems).toHaveCount(5);

  const eventItems = events.getByRole("listitem");
  await expect(eventItems).toHaveCount(3);
  await expect(eventItems.nth(0)).toContainText("AI Platform Engineer");
  await expect(eventItems.nth(0)).toContainText("Zaległe");
  await expect(eventItems.nth(1)).toContainText("AI Data Analyst");
  await expect(eventItems.nth(1)).not.toContainText("Zaległe");
  await expect(eventItems.nth(2)).toContainText("Do ");

  const feedback = overview.getByRole("region", { name: "Feedback do wystawienia", exact: true });
  const feedbackItems = feedback.getByRole("listitem");
  await expect(feedback.getByRole("heading", { name: "Feedback do wystawienia 2" })).toBeVisible();
  await expect(feedbackItems).toHaveCount(2);
  await expect(feedbackItems.nth(0)).toContainText("Marek Nowak");
  await expect(feedbackItems.nth(0)).toContainText("Prośba kandydata");
  await expect(feedbackItems.nth(1)).toContainText("Anna Kowalska");
  await expect(feedbackItems.nth(1)).toContainText("Odrzucono");

  await expect(overview.getByText("AI Support Specialist")).toHaveCount(0);
  await eventItems.nth(1).getByRole("link").click();
  await expect(page).toHaveURL(/overview-event-upcoming/);
  await page.goto("/#/app/kandydaci");

  await page.getByLabel("Szukaj kandydata lub oferty").fill("brak-takiego-kandydata");
  await expect(overview).toBeVisible();
  await expect(pending.getByRole("listitem")).toHaveCount(5);
  await page.getByLabel("Szukaj kandydata lub oferty").fill("");

  const accessibility = await new AxeBuilder({ page }).include(".next-step-overview").analyze();
  expect(accessibility.violations).toEqual([]);

  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: "artifacts/next-step-overview/recruiter-desktop.png",
    fullPage: false,
  });
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "artifacts/next-step-overview/recruiter-mobile.png",
    fullPage: true,
  });

  await choose(page, "Tomasz Zieliński");
  await page.goto("/#/app/kandydaci");
  await expect(page.getByRole("region", { name: "Podsumowanie kolejnych kroków" })).toHaveCount(0);
});
