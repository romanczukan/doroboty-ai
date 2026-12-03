import type { Application } from "./model";
import { formatCompletedOn, formatNextStepDate, nextStepLabel } from "./next-steps";
import { nextStepStatus } from "./next-step-status";

export function NextStepSummary({ application }: { application: Application }) {
  const status = nextStepStatus(application);
  const step = application.nextStep;

  return (
    <aside className="application-next-step-panel" aria-labelledby={`next-step-${application.id}`}>
      <h3 id={`next-step-${application.id}`}>Kolejne kroki</h3>
      <span className="next-step-badge" data-incomplete={status.incomplete}>
        {status.label}
      </span>
      {status.terminal ? (
        <p>Brak kolejnych działań.</p>
      ) : step ? (
        <>
          <p className="application-next-step-kind">{nextStepLabel(step)}</p>
          <p className="application-next-step-date">
            {step.scheduledFor ? (
              <time dateTime={step.scheduledFor}>{formatNextStepDate(step)}</time>
            ) : (
              "Termin nie został jeszcze ustalony."
            )}
          </p>
        </>
      ) : status.completed ? (
        <>
          <p className="application-next-step-kind">{nextStepLabel(status.completed.step)}</p>
          <p className="application-next-step-date">
            Zrealizowano:{" "}
            <time dateTime={status.completed.on}>{formatCompletedOn(status.completed.on)}</time>
          </p>
        </>
      ) : (
        <p>Nie ustalono kolejnego kroku.</p>
      )}
    </aside>
  );
}
