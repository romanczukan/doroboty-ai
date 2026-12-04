import type { Application } from "./model";
import { currentWarsawDate } from "./next-steps";
import { nextStepStatus } from "./next-step-status";

type ActiveStep = NonNullable<Application["nextStep"]>;

export type PendingNextStep = {
  application: Application;
  step: ActiveStep | null;
  completed: { step: ActiveStep; on: string } | null;
  lastActivityAt: string;
};

export type ScheduledNextStep = {
  application: Application;
  step: ActiveStep;
  overdue: boolean;
};

export type PendingFeedback = {
  application: Application;
  requestedAt: string | null;
  rejectedAt: string;
};

function scheduledTime(step: ActiveStep) {
  if (!step.scheduledFor) return Number.POSITIVE_INFINITY;
  // A feedback deadline covers the whole calendar day.
  return step.kind === "feedback"
    ? Date.parse(`${step.scheduledFor}T23:59:59.999Z`)
    : Date.parse(step.scheduledFor);
}

function lastActivityAt(application: Application) {
  const lastEvent = application.events.at(-1)?.at ?? "";
  const lastUpdate = application.nextStepUpdates.at(-1)?.at ?? "";
  return lastEvent > lastUpdate ? lastEvent : lastUpdate;
}

function isOverdue(step: ActiveStep, now: Date) {
  if (!step.scheduledFor) return false;
  return step.kind === "feedback"
    ? step.scheduledFor < currentWarsawDate(now)
    : Date.parse(step.scheduledFor) < now.getTime();
}

export function nextStepOverview(applications: Application[], now: Date = new Date()) {
  const pending: PendingNextStep[] = [];
  const events: ScheduledNextStep[] = [];
  const feedback: PendingFeedback[] = [];

  for (const application of applications) {
    const status = nextStepStatus(application);
    if (status.terminal) {
      if (application.stage === "rejected" && !application.feedback?.providedAt) {
        feedback.push({
          application,
          requestedAt: application.feedback?.requestedAt ?? null,
          rejectedAt: application.events.at(-1)?.at ?? "",
        });
      }
      continue;
    }
    if (application.nextStep?.scheduledFor) {
      events.push({
        application,
        step: application.nextStep,
        overdue: isOverdue(application.nextStep, now),
      });
    } else {
      pending.push({
        application,
        step: application.nextStep,
        completed: status.completed,
        lastActivityAt: lastActivityAt(application),
      });
    }
  }

  events.sort(
    (a, b) =>
      scheduledTime(a.step) - scheduledTime(b.step) ||
      a.application.candidateName.localeCompare(b.application.candidateName, "pl"),
  );
  pending.sort(
    (a, b) =>
      a.lastActivityAt.localeCompare(b.lastActivityAt) ||
      a.application.candidateName.localeCompare(b.application.candidateName, "pl"),
  );
  feedback.sort((a, b) => {
    const requestedDifference = Number(b.requestedAt !== null) - Number(a.requestedAt !== null);
    if (requestedDifference) return requestedDifference;
    return (
      (a.requestedAt ?? a.rejectedAt).localeCompare(b.requestedAt ?? b.rejectedAt) ||
      a.application.candidateName.localeCompare(b.application.candidateName, "pl")
    );
  });

  return { pending, events, feedback };
}
