import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Application } from "./model";
import { formatCompletedOn, formatNextStepDate, nextStepLabel } from "./next-steps";
import {
  nextStepOverview,
  type PendingFeedback,
  type PendingNextStep,
  type ScheduledNextStep,
} from "./next-step-overview";

const COLLAPSED_LIMIT = 5;
const feedbackDateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function OverviewRow({
  application,
  step,
  meta,
  overdue = false,
}: {
  application: Application;
  step: string;
  meta: ReactNode;
  overdue?: boolean;
}) {
  return (
    <li>
      <Link className="next-step-overview-row" to={`/app/kandydaci/${application.id}`}>
        <span className="next-step-overview-person">
          <span className="next-step-overview-name">{application.candidateName}</span>
          <span className="next-step-overview-job">{application.jobTitle}</span>
        </span>
        <span className="next-step-overview-detail">
          <span className="next-step-overview-step">
            {step}
            {overdue && <span className="next-step-overview-overdue">Zaległe</span>}
          </span>
          <span className="next-step-overview-meta">{meta}</span>
        </span>
        <ChevronRight aria-hidden="true" className="next-step-overview-chevron" />
      </Link>
    </li>
  );
}

function pendingCopy(item: PendingNextStep) {
  if (item.completed)
    return {
      step: nextStepLabel(item.completed.step),
      meta: `Zrealizowano ${formatCompletedOn(item.completed.on)} · ustal kolejny krok`,
    };
  if (item.step)
    return {
      step: nextStepLabel(item.step),
      meta: "Brak terminu · uzupełnij datę",
    };
  return { step: "Kolejny krok nieustalony", meta: "Ustal krok i termin" };
}

function PendingRow({ item }: { item: PendingNextStep }) {
  const copy = pendingCopy(item);
  return <OverviewRow application={item.application} step={copy.step} meta={copy.meta} />;
}

function EventRow({ item }: { item: ScheduledNextStep }) {
  return (
    <OverviewRow
      application={item.application}
      step={nextStepLabel(item.step)}
      meta={
        <time dateTime={item.step.scheduledFor ?? undefined}>{formatNextStepDate(item.step)}</time>
      }
      overdue={item.overdue}
    />
  );
}

function FeedbackRow({ item }: { item: PendingFeedback }) {
  return (
    <OverviewRow
      application={item.application}
      step="Feedback po odrzuceniu"
      meta={
        item.requestedAt ? (
          <>
            Prośba kandydata ·{" "}
            <time dateTime={item.requestedAt}>
              {feedbackDateFormat.format(new Date(item.requestedAt))}
            </time>
          </>
        ) : (
          <>
            Odrzucono ·{" "}
            <time dateTime={item.rejectedAt}>
              {feedbackDateFormat.format(new Date(item.rejectedAt))}
            </time>
          </>
        )
      }
    />
  );
}

function OverviewList<T>({
  title,
  items,
  empty,
  children,
}: {
  title: string;
  items: T[];
  empty: string;
  children: (item: T) => ReactNode;
}) {
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, COLLAPSED_LIMIT);

  return (
    <section className="next-step-overview-list" aria-label={title}>
      <h2 className="next-step-overview-title">
        {title} <span className="next-step-overview-count">{items.length}</span>
      </h2>
      {items.length ? (
        <>
          <ul className="next-step-overview-items" id={listId}>
            {visible.map(children)}
          </ul>
          {items.length > COLLAPSED_LIMIT && (
            <Button
              variant="link"
              size="sm"
              className="next-step-overview-more"
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? "Zwiń listę" : `Pokaż wszystkie (${items.length})`}
            </Button>
          )}
        </>
      ) : (
        <p className="next-step-overview-empty">{empty}</p>
      )}
    </section>
  );
}

export function NextStepOverview({ applications }: { applications: Application[] }) {
  const { pending, events, feedback } = nextStepOverview(applications);
  if (!pending.length && !events.length && !feedback.length) return null;

  return (
    <section className="next-step-overview" aria-label="Podsumowanie kolejnych kroków">
      <div className="next-step-overview-columns">
        <OverviewList
          title="Oczekujące"
          items={pending}
          empty="Brak kandydatów czekających na ustalenia."
        >
          {(item) => <PendingRow key={item.application.id} item={item} />}
        </OverviewList>
        <OverviewList
          title="Najbliższe wydarzenia"
          items={events}
          empty="Brak zaplanowanych wydarzeń."
        >
          {(item) => <EventRow key={item.application.id} item={item} />}
        </OverviewList>
        <OverviewList
          title="Feedback do wystawienia"
          items={feedback}
          empty="Brak odrzuconych aplikacji bez feedbacku."
        >
          {(item) => <FeedbackRow key={item.application.id} item={item} />}
        </OverviewList>
      </div>
    </section>
  );
}
