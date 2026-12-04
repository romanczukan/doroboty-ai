import { historyStageLabels, rejectionReasonLabel, type Application } from "./model";
import { formatCompletedOn, formatNextStepDate, nextStepLabel } from "./next-steps";

export type ApplicationHistoryItem = {
  id: string;
  title: string;
  at: string;
  details?: string;
  note?: string;
  publicComment?: string;
};

/** Project private notes at the role boundary; plan changes do not become stage transitions. */
export function applicationHistory(application: Application, audience: "employer" | "candidate") {
  const items: ApplicationHistoryItem[] = application.events.map((event, index) => ({
    id: `stage-${index}`,
    title: historyStageLabels[event.stage],
    at: event.at,
    details: event.closeReason
      ? `Powód zakończenia: ${rejectionReasonLabel(event.closeReason)}`
      : undefined,
    ...(audience === "employer" ? { note: event.note } : {}),
  }));
  application.nextStepUpdates.forEach((update, index) => {
    if (update.reason === "completed" && update.completedOn && update.before) {
      items.push({
        id: `plan-${index}`,
        title: "Krok zrealizowany",
        at: update.at,
        details: `${nextStepLabel(update.before)} · ${formatCompletedOn(update.completedOn)}`,
      });
      return;
    }
    // Completion/closure caused by a stage change is already represented by that stage event.
    if (update.reason !== "updated" || !update.after) return;
    const changedDate =
      update.before?.kind === update.after.kind &&
      update.before.scheduledFor !== update.after.scheduledFor;
    items.push({
      id: `plan-${index}`,
      title: changedDate
        ? "Zmieniono termin kolejnego kroku"
        : update.before
          ? "Zmieniono kolejny krok"
          : "Ustalono kolejny krok",
      at: update.at,
      details: `${nextStepLabel(update.after)} · ${formatNextStepDate(update.after)}${changedDate && update.before?.scheduledFor ? ` (poprzednio: ${formatNextStepDate(update.before)})` : ""}`,
      publicComment: update.comment,
    });
  });
  if (application.feedback?.requestedAt)
    items.push({
      id: "feedback-request",
      title: "Poproszono o feedback",
      at: application.feedback.requestedAt,
      details: application.feedback.requestMessage || undefined,
    });
  if (application.feedback?.providedAt)
    items.push({
      id: "feedback-provided",
      title: "Feedback po odrzuceniu",
      at: application.feedback.providedAt,
      details: application.feedback.text || undefined,
    });
  return items.sort((a, b) => a.at.localeCompare(b.at));
}
