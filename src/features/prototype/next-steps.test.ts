import { describe, expect, it } from "vitest";
import {
  applicationStatus,
  initialState,
  stateSchema,
  transition,
  type State,
  type Stage,
} from "./model";
import { applicationHistory } from "./application-history";
import { nextStepStatus } from "./next-step-status";
import { parseState, serializeState } from "./storage";
import {
  formatNextStepDate,
  meetingInputFromInstant,
  meetingInputToInstant,
  nextStepLabel,
  nextStepSchema,
  type NextStep,
} from "./next-steps";

const now = "2026-11-12T10:00:00.000Z";
const meeting: NextStep = { kind: "interview", scheduledFor: "2026-11-17T09:00:00.000Z" };
function employer() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function plan(state: State, step: NextStep, comment = "") {
  return transition(
    state,
    { type: "next_step", applicationId: "application-example", step, comment },
    now,
  );
}
function stage(state: State, value: Stage, publicComment = "") {
  return transition(
    state,
    {
      type: "stage",
      applicationId: "application-example",
      stage: value,
      note: "Private employer note",
      publicComment,
      ...(value === "rejected"
        ? { closeReason: { kind: "candidate_rejected" as const, text: "" } }
        : {}),
    },
    now,
  );
}
function complete(state: State, completedOn = "2026-11-10") {
  return transition(
    state,
    { type: "complete_step", applicationId: "application-example", completedOn },
    now,
  );
}

describe("next step planning and public history", () => {
  it("allows a step without a date and planning does not change stages or snapshots", () => {
    const before = employer();
    const result = plan(before, { kind: "interview", scheduledFor: null }, "  Termin ustalamy.  ");
    const record = result.applications[0];
    expect(record.nextStep).toEqual({ kind: "interview", scheduledFor: null });
    expect(record.nextStepUpdates[0]).toMatchObject({
      before: null,
      after: record.nextStep,
      comment: "Termin ustalamy.",
    });
    expect(record.stage).toBe(before.applications[0].stage);
    expect(record.events).toEqual(before.applications[0].events);
    expect(record.answer).toBe(before.applications[0].answer);
    expect(record.cv).toBe(before.applications[0].cv);
    expect(before.applications[0].nextStep).toBeNull();
  });
  it("does not record an edit when the step and public comment are unchanged", () => {
    const planned = plan(employer(), meeting, "Pierwszy termin.");
    const unchanged = plan(planned, meeting);
    expect(unchanged.applications[0].nextStepUpdates).toHaveLength(1);
    expect(unchanged.applications[0].nextStep).toEqual(meeting);
    const commented = plan(planned, meeting, "  Nowa wiadomość.  ");
    expect(commented.applications[0].nextStepUpdates).toHaveLength(2);
    expect(commented.applications[0].nextStepUpdates.at(-1)?.comment).toBe("Nowa wiadomość.");
  });
  it("keeps previous dates and optional public comments through rescheduling, export and reload", () => {
    let state = plan(employer(), meeting, "Pierwszy termin.");
    state = plan(
      state,
      { ...meeting, scheduledFor: "2026-11-18T10:30:00.000Z" },
      "Przepraszam za zmianę.",
    );
    state = parseState(serializeState(state));
    expect(state.applications[0].nextStepUpdates.at(-1)).toMatchObject({
      before: meeting,
      comment: "Przepraszam za zmianę.",
    });
    const history = applicationHistory(state.applications[0], "candidate");
    expect(history.at(-1)).toMatchObject({
      title: "Zmieniono termin kolejnego kroku",
      publicComment: "Przepraszam za zmianę.",
    });
    expect(history.at(-1)?.details).toContain("17 listopada 2026");
    expect(history.at(-1)?.details).toContain("18 listopada 2026");
    const withoutComment = plan(state, { kind: "feedback", scheduledFor: "2026-11-20" });
    expect(withoutComment.applications[0].nextStepUpdates.at(-1)?.comment).toBe("");
    expect(withoutComment.applications[0].nextStepUpdates[1].comment).toBe(
      "Przepraszam za zmianę.",
    );
  });
  it("supports a custom step name, keeps it public and round-trips storage", () => {
    const custom: NextStep = {
      kind: "custom",
      label: "Zadanie rekrutacyjne",
      scheduledFor: "2026-11-24T13:00:00.000Z",
    };
    const state = plan(employer(), custom, "Szczegóły wysłane mailem.");
    expect(state.applications[0].nextStep).toEqual(custom);
    expect(parseState(serializeState(state)).applications[0].nextStep).toEqual(custom);
    expect(nextStepLabel(custom)).toBe("Zadanie rekrutacyjne");
    const candidate = applicationHistory(state.applications[0], "candidate");
    expect(candidate.at(-1)?.details).toContain("Zadanie rekrutacyjne");
    expect(candidate.at(-1)?.details).toContain("24 listopada 2026");
    expect(candidate.at(-1)?.publicComment).toBe("Szczegóły wysłane mailem.");
    expect(stateSchema.safeParse(state).success).toBe(true);
  });
  it("plans a contact attempt with a Polish date and time", () => {
    const contact: NextStep = {
      kind: "contact",
      scheduledFor: "2026-11-18T08:30:00.000Z",
    };
    const state = plan(employer(), contact, "Spróbujemy się połączyć.");
    expect(state.applications[0].nextStep).toEqual(contact);
    expect(nextStepLabel(contact)).toBe("Próba kontaktu");
    expect(formatNextStepDate(contact)).toContain("09:30");
    expect(parseState(serializeState(state)).applications[0].nextStep).toEqual(contact);
    expect(applicationHistory(state.applications[0], "candidate").at(-1)?.details).toContain(
      "Próba kontaktu",
    );
    expect(nextStepSchema.safeParse({ kind: "contact", scheduledFor: "2026-11-18" }).success).toBe(
      false,
    );
  });
  it("trims custom names and rejects empty or overlong ones", () => {
    const state = plan(employer(), { kind: "custom", label: "  Zadanie  ", scheduledFor: null });
    expect(state.applications[0].nextStep).toEqual({
      kind: "custom",
      label: "Zadanie",
      scheduledFor: null,
    });
    expect(
      nextStepSchema.safeParse({ kind: "custom", label: "   ", scheduledFor: null }).success,
    ).toBe(false);
    expect(
      nextStepSchema.safeParse({ kind: "custom", label: "x".repeat(101), scheduledFor: null })
        .success,
    ).toBe(false);
  });
  it("records a custom name change and refuses an unrecorded label drift", () => {
    let state = plan(employer(), { kind: "custom", label: "Zadanie", scheduledFor: null });
    state = plan(state, { kind: "custom", label: "Zadanie domowe", scheduledFor: null });
    expect(state.applications[0].nextStepUpdates.at(-1)).toMatchObject({
      before: { kind: "custom", label: "Zadanie" },
      after: { kind: "custom", label: "Zadanie domowe" },
    });
    const history = applicationHistory(state.applications[0], "employer");
    expect(history.at(-1)?.title).toBe("Zmieniono kolejny krok");
    expect(history.at(-1)?.details).toContain("Zadanie domowe");
    const drift = structuredClone(state);
    drift.applications[0].nextStep = {
      kind: "custom",
      label: "Inna nazwa",
      scheduledFor: null,
    };
    expect(stateSchema.safeParse(drift).success).toBe(false);
  });
  it("derives the in-progress status from next-step activity without a stage event", () => {
    const before = employer();
    expect(applicationStatus(before.applications[0])).toBe("submitted");
    const planned = plan(before, meeting);
    expect(applicationStatus(planned.applications[0])).toBe("in_progress");
    expect(planned.applications[0].events).toEqual(before.applications[0].events);
    const completed = complete(planned);
    expect(applicationStatus(completed.applications[0])).toBe("in_progress");
    const hired = stage(completed, "hired");
    expect(applicationStatus(hired.applications[0])).toBe("hired");
  });
  it("projects public stage comments while excluding every private recruiting note", () => {
    const state = stage(
      plan(employer(), meeting, "Zapraszamy."),
      "rejected",
      "Przeglądamy aplikację.",
    );
    const candidate = applicationHistory(state.applications[0], "candidate");
    expect(candidate.some((item) => item.publicComment === "Przeglądamy aplikację.")).toBe(true);
    expect(JSON.stringify(candidate)).not.toContain("Private employer note");
    expect(
      applicationHistory(state.applications[0], "employer").some(
        (item) => item.note === "Private employer note",
      ),
    ).toBe(true);
  });
  it("restricts planning to the employer of the application company", () => {
    for (const id of [
      null,
      "candidate-marek",
      "candidate-anna",
      "employer-northstar",
      "operator",
    ]) {
      const state = transition(initialState(), { type: "select_person", id });
      expect(() => plan(state, meeting)).toThrow();
    }
    expect(() =>
      transition(
        employer(),
        { type: "next_step", applicationId: "missing", step: meeting, comment: "" },
        now,
      ),
    ).toThrow();
  });
  it("keeps a planned first interview until the employer closes the process", () => {
    const planned = plan(employer(), meeting);
    expect(planned.applications[0].nextStep).toEqual(meeting);
    const hired = stage(planned, "hired");
    expect(hired.applications[0].nextStep).toBeNull();
    expect(hired.applications[0].nextStepUpdates.at(-1)).toMatchObject({
      before: meeting,
      after: null,
      reason: "closed",
    });
    expect(hired.applications[0].events.at(-1)?.stage).toBe("hired");
    expect(stateSchema.safeParse(hired).success).toBe(true);
  });
  it("marks a planned step complete with an actual date without changing the stage", () => {
    const before = plan(employer(), meeting, "Termin potwierdzony.");
    const state = complete(before, "2026-11-10");
    const record = state.applications[0];
    expect(record.nextStep).toBeNull();
    expect(record.stage).toBe(before.applications[0].stage);
    expect(record.events).toEqual(before.applications[0].events);
    expect(nextStepStatus(record)).toMatchObject({
      label: "Zrealizowano",
      incomplete: false,
      completed: { step: meeting, on: "2026-11-10" },
    });
    expect(record.nextStepUpdates.at(-1)).toMatchObject({
      before: meeting,
      after: null,
      reason: "completed",
      completedOn: "2026-11-10",
      at: now,
    });
    const history = applicationHistory(record, "candidate");
    expect(history.at(-1)).toMatchObject({
      title: "Krok zrealizowany",
      at: now,
    });
    expect(history.at(-1)?.details).toContain("Pierwsza rozmowa");
    expect(history.at(-1)?.details).toContain("10 listopada 2026");
    expect(history.at(-1)?.details).not.toContain("17 listopada 2026");
    expect(JSON.stringify(history)).not.toContain("Private employer note");
    expect(parseState(serializeState(state)).applications[0].nextStepUpdates.at(-1)).toEqual(
      record.nextStepUpdates.at(-1),
    );
  });
  it("completes steps without a scheduled date and lets the employer plan the next steps", () => {
    let state = complete(plan(employer(), { kind: "technical", scheduledFor: null }));
    expect(state.applications[0].nextStep).toBeNull();
    expect(state.applications[0].nextStepUpdates.at(-1)?.completedOn).toBe("2026-11-10");
    const feedback = plan(state, { kind: "feedback", scheduledFor: "2026-11-20" });
    expect(feedback.applications[0].nextStep).toEqual({
      kind: "feedback",
      scheduledFor: "2026-11-20",
    });
    expect(feedback.applications[0].nextStepUpdates).toHaveLength(3);
    const history = applicationHistory(feedback.applications[0], "candidate");
    expect(history.map((item) => item.title)).toEqual([
      "Aplikacja wysłana",
      "Ustalono kolejny krok",
      "Krok zrealizowany",
      "Ustalono kolejny krok",
    ]);
    state = complete(feedback, "2026-11-11");
    expect(state.applications[0].nextStepUpdates.at(-1)).toMatchObject({
      before: { kind: "feedback", scheduledFor: "2026-11-20" },
      reason: "completed",
      completedOn: "2026-11-11",
    });
    expect(applicationHistory(state.applications[0], "candidate").at(-1)?.details).toBe(
      "Przekazanie feedbacku · 11 listopada 2026",
    );
  });
  it("rejects future or invalid completion dates and unavailable targets", () => {
    const planned = plan(employer(), meeting);
    expect(() => complete(planned, "2026-11-13")).toThrow("przyszłości");
    expect(() => complete(planned, "2026-02-30")).toThrow("poprawną datę");
    expect(() => complete(employer(), "2026-11-10")).toThrow("zaplanowanego kroku");
    expect(() =>
      transition(
        planned,
        { type: "complete_step", applicationId: "missing", completedOn: "2026-11-10" },
        now,
      ),
    ).toThrow();
    for (const id of [
      null,
      "candidate-marek",
      "candidate-anna",
      "employer-northstar",
      "operator",
    ]) {
      const state = transition(planned, { type: "select_person", id });
      expect(() => complete(state)).toThrow();
    }
  });
  it("uses the Polish calendar day for completion dates and old saves", () => {
    const planned = plan(employer(), meeting);
    const lateWarsaw = "2026-11-12T23:30:00.000Z";
    expect(
      transition(
        planned,
        { type: "complete_step", applicationId: "application-example", completedOn: "2026-11-13" },
        lateWarsaw,
      ).applications[0].nextStepUpdates.at(-1)?.completedOn,
    ).toBe("2026-11-13");
    expect(() =>
      transition(
        planned,
        { type: "complete_step", applicationId: "application-example", completedOn: "2026-11-14" },
        lateWarsaw,
      ),
    ).toThrow("przyszłości");
    const raw = JSON.parse(serializeState(planned));
    delete raw.applications[0].nextStepUpdates[0].completedOn;
    expect(
      parseState(JSON.stringify(raw)).applications[0].nextStepUpdates[0].completedOn,
    ).toBeNull();
    const inconsistent = complete(planned, "2026-11-10");
    inconsistent.applications[0].nextStepUpdates.at(-1)!.completedOn = "2026-11-20";
    expect(stateSchema.safeParse(inconsistent).success).toBe(false);
    const misplaced = plan(employer(), meeting);
    misplaced.applications[0].nextStepUpdates[0].completedOn = "2026-11-10";
    expect(stateSchema.safeParse(misplaced).success).toBe(false);
  });
  it.each(["rejected", "withdrawn", "hired"] as const)(
    "closes plans and blocks further planning after %s",
    (end) => {
      let state = plan(employer(), { kind: "technical", scheduledFor: null });
      if (end === "withdrawn") {
        state = transition(state, { type: "select_person", id: "candidate-marek" });
        state = transition(state, { type: "withdraw", applicationId: "application-example" }, now);
      } else {
        state = stage(state, end, "Dziękujemy za udział.");
      }
      expect(state.applications[0].nextStep).toBeNull();
      expect(state.applications[0].nextStepUpdates.at(-1)?.reason).toBe("closed");
      state = transition(state, { type: "select_person", id: "employer-brightlabs" });
      expect(() => plan(state, meeting)).toThrow("zakończony");
      expect(parseState(serializeState(state))).toEqual(state);
    },
  );
  it("accepts old version-1 saves and rejects inconsistent new histories without changing input", () => {
    const raw = JSON.parse(serializeState(initialState()));
    delete raw.applications[0].nextStep;
    delete raw.applications[0].nextStepUpdates;
    const restored = parseState(JSON.stringify(raw));
    expect(restored.applications[0].nextStep).toBeNull();
    expect(restored.applications[0].nextStepUpdates).toEqual([]);
    const broken = plan(employer(), meeting);
    broken.applications[0].nextStep = null;
    expect(() => parseState(serializeState(broken))).toThrow("Dotychczasowy stan");
    const badOrder = plan(plan(employer(), meeting), { kind: "feedback", scheduledFor: null });
    badOrder.applications[0].nextStepUpdates[1].at = "2026-11-01T00:00:00.000Z";
    expect(stateSchema.safeParse(badOrder).success).toBe(false);
    expect(raw.applications[0]).not.toHaveProperty("nextStep");
  });
  it("validates dates/comments and never auto-completes elapsed plans", () => {
    expect(nextStepSchema.safeParse({ kind: "feedback", scheduledFor: "2026-02-30" }).success).toBe(
      false,
    );
    expect(
      nextStepSchema.safeParse({ kind: "feedback", scheduledFor: meeting.scheduledFor }).success,
    ).toBe(false);
    expect(
      nextStepSchema.safeParse({ kind: "interview", scheduledFor: "2026-11-17" }).success,
    ).toBe(false);
    expect(() => plan(employer(), meeting, "x".repeat(2001))).toThrow();
    expect(() => stage(employer(), "rejected", "x".repeat(2001))).toThrow();
    const expired: NextStep = { kind: "feedback", scheduledFor: "2026-11-03" };
    const result = plan(employer(), expired);
    expect(parseState(serializeState(result)).applications[0].nextStep).toEqual(expired);
  });
});

describe("Polish schedules independent of the device time zone", () => {
  it.each([
    ["2026-01-17T10:00", "2026-01-17T09:00:00.000Z"],
    ["2026-07-17T10:00", "2026-07-17T08:00:00.000Z"],
    ["2026-11-17T00:15", "2026-11-16T23:15:00.000Z"],
    ["2026-03-29T03:30", "2026-03-29T01:30:00.000Z"],
    ["2026-10-25T03:30", "2026-10-25T02:30:00.000Z"],
  ])("round-trips %s", (input, instant) => {
    expect(meetingInputToInstant(input)).toBe(instant);
    expect(meetingInputFromInstant(instant)).toBe(input);
  });
  it.each(["2026-03-29T02:30", "2026-10-25T02:30"])(
    "rejects nonexistent/ambiguous local time %s",
    (input) => {
      expect(() => meetingInputToInstant(input)).toThrow("zmiany czasu");
    },
  );
  it.each(["not-a-date", "2026-02-30T10:00", "2026-11-17T25:00"])(
    "rejects invalid date %s",
    (input) => {
      expect(() => meetingInputToInstant(input)).toThrow("poprawną datę");
    },
  );
  it("formats meetings and date-only feedback deadlines in Polish", () => {
    expect(formatNextStepDate(meeting)).toContain("10:00");
    expect(formatNextStepDate({ kind: "feedback", scheduledFor: "2026-11-20" })).toBe(
      "Do 20 listopada 2026",
    );
    expect(formatNextStepDate({ kind: "interview", scheduledFor: null })).toContain("nie został");
  });
});
