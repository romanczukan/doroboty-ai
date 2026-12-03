import type { Application } from "./model";

export function nextStepStatus(
  application: Pick<Application, "stage" | "nextStep" | "nextStepUpdates">,
) {
  const { nextStep: step } = application;
  const terminal = ["withdrawn", "rejected", "hired"].includes(application.stage);
  const lastUpdate = application.nextStepUpdates.at(-1);
  const previous = lastUpdate?.before;
  const completed =
    !terminal &&
    !step &&
    lastUpdate?.reason === "completed" &&
    lastUpdate.completedOn &&
    lastUpdate.before
      ? { step: lastUpdate.before, on: lastUpdate.completedOn }
      : null;
  const rescheduled = Boolean(
    lastUpdate?.reason === "updated" &&
    previous &&
    step &&
    previous.kind === step.kind &&
    previous.scheduledFor &&
    previous.scheduledFor !== step.scheduledFor,
  );

  return {
    terminal,
    completed,
    incomplete: !terminal && !completed && (!step || !step.scheduledFor),
    rescheduled,
    label: terminal
      ? "Proces zakończony"
      : completed
        ? "Zrealizowano"
        : !step || !step.scheduledFor
          ? "Do uzupełnienia"
          : rescheduled
            ? "Termin zmieniony"
            : "Zaplanowano",
  };
}
