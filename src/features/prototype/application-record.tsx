import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { BackLink } from "@/components/back-link";
import { ProcessTimeline } from "@/components/process-timeline";
import { RecordSheet } from "@/components/record-sheet";
import { CvAttachment } from "./cv-attachment";
import { MatchScore } from "./match-score";
import { applicationStatus, applicationStatusLabels, type Application } from "./model";
import type { ApplicationHistoryItem } from "./application-history";

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Role controllers authorize the record and project the history before rendering. */
export function ApplicationRecord({
  application,
  companyName,
  audience,
  history,
  job,
  statusRef,
  children,
  footer,
  nextSteps,
}: {
  application: Pick<
    Application,
    | "candidateId"
    | "candidateName"
    | "jobTitle"
    | "stage"
    | "events"
    | "nextStepUpdates"
    | "answer"
    | "cv"
    | "score"
    | "summary"
    | "availability"
  >;
  companyName: string;
  audience: "candidate" | "employer";
  history: ApplicationHistoryItem[];
  job?: { slug: string; published: boolean } | null;
  statusRef?: Ref<HTMLSpanElement>;
  children?: ReactNode;
  footer?: ReactNode;
  nextSteps: ReactNode;
}) {
  const candidate = audience === "candidate";
  const title = candidate ? application.jobTitle : application.candidateName;
  const status = applicationStatus(application);
  const submitted = history[0];
  return (
    <article className="recruiting-record">
      <header className="recruiting-header">
        <nav aria-label="Ścieżka nawigacji" className="record-breadcrumb">
          <BackLink to={candidate ? "/app/aplikacje" : "/app/kandydaci"}>
            {candidate ? "Moje aplikacje" : "Kandydaci"}
          </BackLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{title}</span>
        </nav>
        <h1>{title}</h1>
        <div className="record-meta">
          {candidate ? (
            job?.published ? (
              <Link className="record-job-link" to={`/oferty/${job.slug}`}>
                Zobacz pełną treść ogłoszenia <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <span className="record-caption">Ogłoszenie nie jest już dostępne</span>
            )
          ) : (
            <span>
              {application.jobTitle} · {companyName}
            </span>
          )}
          <span className="record-stage" data-stage={status} tabIndex={-1} ref={statusRef}>
            {applicationStatusLabels[status]}
          </span>
          <MatchScore score={application.score} />
          {submitted && (
            <span>
              Złożona:{" "}
              <time dateTime={submitted.at}>{dateFormat.format(new Date(submitted.at))}</time>
            </span>
          )}
        </div>
      </header>
      {nextSteps}
      {!candidate && (
        <section
          className="candidate-availability-summary"
          aria-labelledby="recruiting-candidate-availability-heading"
        >
          <h2 id="recruiting-candidate-availability-heading">Gotowość do rozpoczęcia pracy</h2>
          <p>
            {application.availability ||
              "Kandydat nie podał informacji o gotowości do rozpoczęcia pracy."}
          </p>
        </section>
      )}
      <div className="recruiting-layout">
        <RecordSheet
          label={candidate ? "Twoja wysłana aplikacja" : "Materiały kandydata"}
          sections={[
            {
              value: "answer",
              label: "Odpowiedź",
              content: (
                <>
                  <h3>Przesłana aplikacja</h3>
                  <p>{application.answer}</p>
                </>
              ),
            },
            {
              value: "cv",
              label: "CV",
              content: (
                <>
                  <h3>CV z momentu aplikowania</h3>
                  <CvAttachment
                    candidateId={application.candidateId}
                    fallbackText={application.cv}
                    layout="row"
                    preview
                  />
                </>
              ),
            },
          ]}
          footer={footer}
        >
          {children}
        </RecordSheet>
        <aside className="recruiting-margin" aria-label="Historia i podsumowanie">
          <section aria-labelledby="process-heading">
            <h2 id="process-heading">Historia procesu</h2>
            <ProcessTimeline
              items={history.map((event, index) => ({
                id: `${index}-${event.id}`,
                title: event.title,
                dateTime: event.at,
                content:
                  event.details || event.note || event.publicComment ? (
                    <>
                      {event.details && <p>{event.details}</p>}
                      {event.note && <p>{event.note}</p>}
                      {event.publicComment && (
                        <p>
                          <span className="record-caption">Komentarz dla kandydata: </span>
                          {event.publicComment}
                        </p>
                      )}
                    </>
                  ) : undefined,
              }))}
            />
          </section>
          <section className="record-summary" aria-labelledby="summary-heading">
            <h2 id="summary-heading">Podsumowanie</h2>
            <p>{application.summary}</p>
          </section>
        </aside>
      </div>
    </article>
  );
}
