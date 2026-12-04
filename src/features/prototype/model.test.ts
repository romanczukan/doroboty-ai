import { describe, expect, it } from "vitest";
import { initialState, nextStages, stages, transition, stateSchema, type State } from "./model";
import { applicationHistory } from "./application-history";
const time = "2026-11-03T10:00:00.000Z";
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
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(1);
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("moves from submission straight to a terminal decision", () => {
    expect(stages).toEqual(["submitted", "rejected", "withdrawn", "hired"]);
    expect(nextStages.submitted).toEqual(["hired", "rejected"]);
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "submitted", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(
      s,
      { type: "stage", applicationId: "application-anna", stage: "hired", note: "Employer note" },
      time,
    );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(2);
    expect(s.applications.at(-1)?.events.at(-1)?.closeReason).toBeNull();
  });
  it("requires and exposes a reason when rejecting an application", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "rejected", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(
      s,
      {
        type: "stage",
        applicationId: "application-anna",
        stage: "rejected",
        note: "",
        publicComment: "Dziękujemy za udział.",
        closeReason: { kind: "process_unavailable", text: "" },
      },
      time,
    );
    const application = s.applications.at(-1)!;
    expect(application.events.at(-1)?.closeReason).toEqual({
      kind: "process_unavailable",
      text: "",
    });
    expect(applicationHistory(application, "candidate").at(-1)).toMatchObject({
      title: "Proces zakończony",
      details: "Powód zakończenia: Brak możliwości kontynuowania rekrutacji",
      publicComment: "Dziękujemy za udział.",
    });
  });
  it("requires a trimmed custom text for the other rejection reason", () => {
    const s = as(submitted(), "employer-brightlabs");
    const base = {
      type: "stage" as const,
      applicationId: "application-anna",
      stage: "rejected" as const,
      note: "",
    };
    expect(() =>
      transition(s, { ...base, closeReason: { kind: "other", text: "   " } }, time),
    ).toThrow();
    expect(() =>
      transition(s, { ...base, closeReason: { kind: "other", text: "x".repeat(51) } }, time),
    ).toThrow();
    const result = transition(
      s,
      { ...base, closeReason: { kind: "other", text: "  Budżet zamknięty  " } },
      time,
    );
    expect(result.applications.at(-1)?.events.at(-1)?.closeReason).toEqual({
      kind: "other",
      text: "Budżet zamknięty",
    });
    expect(applicationHistory(result.applications.at(-1)!, "candidate").at(-1)?.details).toBe(
      "Powód zakończenia: Inne: Budżet zamknięty",
    );
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "hired", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "hired", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications
      .at(-1)!
      .events.push(
        { stage: "hired", at: time, note: "", closeReason: null },
        { stage: "rejected", at: time, note: "", closeReason: null },
      );
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});
