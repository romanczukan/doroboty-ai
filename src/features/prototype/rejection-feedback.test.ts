import { describe, expect, it } from "vitest";
import { applicationHistory } from "./application-history";
import {
  feedbackMaxLength,
  feedbackMessageMaxLength,
  initialState,
  stateSchema,
  transition,
  type State,
} from "./model";

const submittedAt = "2026-11-03T10:00:00.000Z";
const rejectedAt = "2026-11-04T10:00:00.000Z";
const requestedAt = "2026-11-05T10:00:00.000Z";
const providedAt = "2026-11-06T10:00:00.000Z";

function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}

function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    submittedAt,
    "application-anna",
  );
}

function rejected(feedback?: string) {
  return transition(
    as(submitted(), "employer-brightlabs"),
    {
      type: "stage",
      applicationId: "application-anna",
      stage: "rejected",
      note: "",
      closeReason: { kind: "candidate_rejected", text: "" },
      ...(feedback ? { feedback } : {}),
    },
    rejectedAt,
  );
}

describe("rejection feedback", () => {
  it("stores feedback delivered together with the rejection decision", () => {
    const state = rejected("  Świetna rozmowa, zabrakło doświadczenia w X.  ");
    const application = state.applications.at(-1)!;

    expect(application.feedback).toEqual({
      requestedAt: null,
      requestMessage: "",
      providedAt: rejectedAt,
      text: "Świetna rozmowa, zabrakło doświadczenia w X.",
    });
    expect(applicationHistory(application, "candidate").at(-1)).toMatchObject({
      title: "Feedback po odrzuceniu",
      details: "Świetna rozmowa, zabrakło doświadczenia w X.",
    });
  });

  it("lets the candidate request feedback and the recruiter deliver it once", () => {
    let state = rejected();
    state = as(state, "candidate-anna");
    state = transition(
      state,
      {
        type: "request_feedback",
        applicationId: "application-anna",
        message: "  Proszę o informację, co mogę poprawić.  ",
      },
      requestedAt,
    );

    expect(state.applications.at(-1)?.feedback).toEqual({
      requestedAt,
      requestMessage: "Proszę o informację, co mogę poprawić.",
      providedAt: null,
      text: "",
    });
    expect(applicationHistory(state.applications.at(-1)!, "employer")).toContainEqual(
      expect.objectContaining({
        title: "Poproszono o feedback",
        details: "Proszę o informację, co mogę poprawić.",
      }),
    );

    state = as(state, "employer-brightlabs");
    state = transition(
      state,
      {
        type: "provide_feedback",
        applicationId: "application-anna",
        text: "  Mocna analiza i dobre pytania.  ",
      },
      providedAt,
    );

    const application = state.applications.at(-1)!;
    expect(application.feedback).toEqual({
      requestedAt,
      requestMessage: "Proszę o informację, co mogę poprawić.",
      providedAt,
      text: "Mocna analiza i dobre pytania.",
    });
    expect(applicationHistory(application, "candidate")).toContainEqual(
      expect.objectContaining({
        title: "Feedback po odrzuceniu",
        details: "Mocna analiza i dobre pytania.",
      }),
    );
    expect(() =>
      transition(
        as(state, "candidate-anna"),
        { type: "request_feedback", applicationId: "application-anna", message: "" },
        providedAt,
      ),
    ).toThrow("Feedback został już wystawiony.");
    expect(() =>
      transition(
        as(state, "employer-brightlabs"),
        { type: "provide_feedback", applicationId: "application-anna", text: "Kolejny tekst." },
        providedAt,
      ),
    ).toThrow("Feedback został już wystawiony.");
  });

  it("enforces role, company and rejection boundaries", () => {
    const state = rejected();

    expect(() =>
      transition(
        as(state, "candidate-marek"),
        { type: "request_feedback", applicationId: "application-anna", message: "" },
        requestedAt,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(state, "employer-northstar"),
        { type: "provide_feedback", applicationId: "application-anna", text: "Feedback." },
        providedAt,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-anna"),
        { type: "request_feedback", applicationId: "application-anna", message: "" },
        requestedAt,
      ),
    ).toThrow("po odrzuceniu");
    expect(() =>
      transition(
        as(submitted(), "employer-brightlabs"),
        {
          type: "stage",
          applicationId: "application-anna",
          stage: "rejected",
          note: "",
          closeReason: { kind: "candidate_rejected", text: "" },
          feedback: "x".repeat(feedbackMaxLength + 1),
        },
        rejectedAt,
      ),
    ).toThrow();
  });

  it("validates optional request messages and feedback length", () => {
    const state = rejected();

    expect(() =>
      transition(
        as(state, "candidate-anna"),
        {
          type: "request_feedback",
          applicationId: "application-anna",
          message: "x".repeat(feedbackMessageMaxLength + 1),
        },
        requestedAt,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(state, "employer-brightlabs"),
        {
          type: "provide_feedback",
          applicationId: "application-anna",
          text: "x".repeat(feedbackMaxLength + 1),
        },
        providedAt,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(state, "employer-brightlabs"),
        { type: "provide_feedback", applicationId: "application-anna", text: "   " },
        providedAt,
      ),
    ).toThrow();
  });

  it("reads older local saves without the feedback field", () => {
    const raw = JSON.parse(JSON.stringify(initialState()));
    delete raw.applications[0].feedback;

    expect(stateSchema.parse(raw).applications[0].feedback).toBeNull();
  });
});
