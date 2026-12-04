import { describe, expect, it } from "vitest";
import { initialState, type Application, type Stage } from "./model";
import { nextStepOverview } from "./next-step-overview";
import type { NextStep, NextStepUpdate } from "./next-steps";

const now = new Date("2026-11-12T10:00:00.000Z");
const base = initialState().applications[0];

function interview(scheduledFor: string | null): NextStep {
  return { kind: "interview", scheduledFor };
}

function feedback(scheduledFor: string | null): NextStep {
  return { kind: "feedback", scheduledFor };
}

function activity(at: string): Pick<Application, "events"> {
  return {
    events: [
      { stage: "submitted", at: "2026-10-01T09:00:00.000Z", note: "", closeReason: null },
      { stage: "reviewed", at, note: "", closeReason: null },
    ],
  };
}

function makeApplication(
  id: string,
  candidateName: string,
  overrides: Partial<Application> = {},
): Application {
  return {
    ...base,
    id,
    candidateName,
    stage: "submitted",
    nextStep: null,
    nextStepUpdates: [],
    ...activity("2026-11-01T09:00:00.000Z"),
    ...overrides,
  };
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

function terminal(stage: Stage, application: Application): Application {
  return {
    ...application,
    stage,
    nextStep: null,
    nextStepUpdates: [update("2026-11-02T09:00:00.000Z", interview(null), null, "closed")],
    events: [
      ...application.events,
      { stage, at: "2026-11-02T09:00:00.000Z", note: "", closeReason: null },
    ],
  };
}

describe("recruiter next-step overview", () => {
  it("splits active applications and omits terminal processes", () => {
    const completedStep = interview("2026-11-05T09:00:00.000Z");
    const completed = makeApplication("completed", "Ewa", {
      nextStepUpdates: [
        update("2026-11-06T09:00:00.000Z", completedStep, null, "completed", "2026-11-05"),
      ],
    });
    const scheduled = makeApplication("scheduled", "Jan", {
      nextStep: interview("2026-11-17T09:00:00.000Z"),
    });
    const applications = [
      makeApplication("missing", "Ala"),
      makeApplication("undated", "Ola", { nextStep: interview(null) }),
      completed,
      scheduled,
      terminal("withdrawn", makeApplication("withdrawn", "Wisia")),
      terminal("rejected", makeApplication("rejected", "Rysiek")),
      terminal("hired", makeApplication("hired", "Halina")),
    ];

    const result = nextStepOverview(applications, now);

    expect(result.pending.map((item) => item.application.id)).toEqual([
      "missing",
      "undated",
      "completed",
    ]);
    expect(result.events.map((item) => item.application.id)).toEqual(["scheduled"]);
    expect(result.pending[2].completed).toEqual({ step: completedStep, on: "2026-11-05" });
  });

  it("orders pending processes by the oldest activity first", () => {
    const applications = [
      makeApplication("later", "Zofia", activity("2026-11-05T09:00:00.000Z")),
      makeApplication("oldest", "Adam", activity("2026-11-01T09:00:00.000Z")),
      makeApplication("tie", "Barbara", activity("2026-11-01T09:00:00.000Z")),
    ];

    const result = nextStepOverview(applications, now);

    expect(result.pending.map((item) => item.application.id)).toEqual(["oldest", "tie", "later"]);
    expect(result.pending.map((item) => item.lastActivityAt)).toEqual([
      "2026-11-01T09:00:00.000Z",
      "2026-11-01T09:00:00.000Z",
      "2026-11-05T09:00:00.000Z",
    ]);
  });

  it("orders dated steps chronologically and marks passed terms overdue", () => {
    const applications = [
      makeApplication("future-interview", "Ala", {
        nextStep: interview("2026-11-17T09:00:00.000Z"),
      }),
      makeApplication("today-feedback", "Ola", {
        nextStep: feedback("2026-11-12"),
      }),
      makeApplication("past-interview", "Jan", {
        nextStep: interview("2026-11-10T09:00:00.000Z"),
      }),
      makeApplication("tomorrow-feedback", "Ewa", {
        nextStep: feedback("2026-11-13"),
      }),
      makeApplication("yesterday-feedback", "Rysiek", {
        nextStep: feedback("2026-11-11"),
      }),
    ];

    const result = nextStepOverview(applications, now);

    expect(result.events.map((item) => item.application.id)).toEqual([
      "past-interview",
      "yesterday-feedback",
      "today-feedback",
      "tomorrow-feedback",
      "future-interview",
    ]);
    expect(result.events.map((item) => item.overdue)).toEqual([true, true, false, false, false]);
  });

  it("returns empty lists when only non-rejected terminal processes exist", () => {
    const applications = [
      terminal("withdrawn", makeApplication("withdrawn", "Wisia")),
      terminal("hired", makeApplication("hired", "Halina")),
    ];

    expect(nextStepOverview(applications, now)).toEqual({ pending: [], events: [], feedback: [] });
  });

  it("lists rejected applications without feedback and prioritises candidate requests", () => {
    const requested = terminal("rejected", makeApplication("requested", "Rysiek"));
    requested.feedback = {
      requestedAt: "2026-11-03T09:00:00.000Z",
      requestMessage: "Proszę o wskazówki.",
      providedAt: null,
      text: "",
    };
    const notRequested = terminal("rejected", makeApplication("not-requested", "Ala"));
    const provided = terminal("rejected", makeApplication("provided", "Ola"));
    provided.feedback = {
      requestedAt: null,
      requestMessage: "",
      providedAt: "2026-11-04T09:00:00.000Z",
      text: "Dziękujemy za rozmowę.",
    };

    const result = nextStepOverview(
      [notRequested, provided, requested, terminal("hired", makeApplication("hired", "Halina"))],
      now,
    );

    expect(result.feedback.map((item) => item.application.id)).toEqual([
      "requested",
      "not-requested",
    ]);
    expect(result.feedback[0].requestedAt).toBe("2026-11-03T09:00:00.000Z");
    expect(result.feedback[1].requestedAt).toBeNull();
  });
});
