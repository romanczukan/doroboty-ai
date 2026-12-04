import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { usePostHog } from "@posthog/react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ApplicationRecord } from "./application-record";
import type { Application } from "./model";
import { usePrototype } from "./store";
import { applicationHistory } from "./application-history";
import { NextStepCard } from "./next-step-card";
import { CandidateFeedback } from "./rejection-feedback";

export function CandidateApplication({ application }: { application: Application }) {
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const [params] = useSearchParams();
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"status" | "trigger" | "confirm" | null>(null);
  const company = state.companies.find((item) => item.id === application.companyId);
  const job = state.jobs.find((item) => item.id === application.jobId);
  const terminal = ["withdrawn", "rejected", "hired"].includes(application.stage);

  useLayoutEffect(() => {
    const targets = { status: statusRef, trigger: triggerRef, confirm: confirmRef };
    if (focusAfter.current) targets[focusAfter.current].current?.focus();
    focusAfter.current = null;
  }, [confirming, application.stage]);

  return (
    <>
      <ApplicationRecord
        application={application}
        companyName={company?.name ?? ""}
        audience="candidate"
        history={applicationHistory(application, "candidate")}
        job={job ? { slug: job.slug, published: job.publicationStatus === "published" } : null}
        nextSteps={
          <>
            <NextStepCard key={application.id} application={application} />
            <CandidateFeedback application={application} />
          </>
        }
        statusRef={statusRef}
        footer={
          terminal ? (
            <p className="record-caption">
              {application.stage === "withdrawn"
                ? "Aplikacja została wycofana."
                : "Proces rekrutacyjny został zakończony."}
            </p>
          ) : confirming ? (
            <div className="record-withdrawal">
              <p>Czy na pewno chcesz wycofać aplikację?</p>
              <div className="record-actions">
                <Button
                  ref={confirmRef}
                  variant="destructive"
                  onClick={() => {
                    if (run({ type: "withdraw", applicationId: application.id })) {
                      posthog.capture("application_withdrawn");
                      focusAfter.current = "status";
                      setConfirming(false);
                      setAnnouncement("Aplikacja została wycofana.");
                    }
                  }}
                >
                  Potwierdź wycofanie
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "trigger";
                    setConfirming(false);
                  }}
                >
                  Anuluj
                </Button>
              </div>
            </div>
          ) : (
            <div className="record-withdrawal">
              <p className="record-caption">
                To kopia aplikacji z momentu wysłania. Późniejsze zmiany profilu jej nie zmieniają.
              </p>
              <div className="record-actions">
                <Button
                  ref={triggerRef}
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "confirm";
                    setConfirming(true);
                  }}
                >
                  Wycofaj aplikację
                </Button>
              </div>
            </div>
          )
        }
      >
        {application.stage !== "rejected" && (
          <CandidateAvailability
            key={application.id}
            applicationId={application.id}
            candidateId={application.candidateId}
            availability={application.availability}
            readOnly={application.stage === "withdrawn"}
            focusOnMount={params.get("gotowosc") === "1"}
          />
        )}
      </ApplicationRecord>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}

function CandidateAvailability({
  applicationId,
  candidateId,
  availability,
  readOnly,
  focusOnMount,
}: {
  applicationId: string;
  candidateId: string;
  availability: string;
  readOnly: boolean;
  focusOnMount: boolean;
}) {
  const { run } = usePrototype();
  const posthog = usePostHog();
  const [value, setValue] = useState(availability);
  const [editing, setEditing] = useState(!availability && !readOnly);
  const [shareAcrossApplications, setShareAcrossApplications] = useState(false);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => setValue(availability), [availability]);
  useEffect(() => {
    if (readOnly) setEditing(false);
  }, [readOnly]);
  useEffect(() => {
    if (!focusOnMount) return;
    // The shell moves focus to main after route changes, so wait one frame.
    const frame = requestAnimationFrame(() => {
      const heading = headingRef.current;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusOnMount]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      run({
        type: "availability",
        applicationId,
        value,
        shareAcrossApplications,
      })
    ) {
      posthog.capture("candidate_availability_saved", {
        shared_across_applications: shareAcrossApplications,
      });
      setMessage("Gotowość do rozpoczęcia pracy została zapisana.");
      setEditing(false);
    }
  }

  return (
    <section aria-labelledby="candidate-availability-heading">
      <h3
        id="candidate-availability-heading"
        className="candidate-availability-heading"
        tabIndex={-1}
        ref={headingRef}
      >
        Gotowość do rozpoczęcia pracy
      </h3>
      {editing && !readOnly ? (
        <form className="candidate-availability-form" onSubmit={save}>
          <label htmlFor={`candidate-availability-${candidateId}`}>
            Od kiedy możesz rozpocząć nową pracę?
          </label>
          <p className="record-caption" id="candidate-availability-hint">
            Możesz podać datę lub opisać swoją sytuację, np. „od zaraz” albo „po miesiącu
            wypowiedzenia”.
          </p>
          <Input
            id={`candidate-availability-${candidateId}`}
            aria-describedby="candidate-availability-hint"
            maxLength={300}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setMessage("");
            }}
            placeholder="np. Od zaraz, od stycznia 2027, po miesiącu wypowiedzenia"
          />
          <label className="candidate-availability-share">
            <Checkbox
              checked={shareAcrossApplications}
              onCheckedChange={(checked) => setShareAcrossApplications(checked === true)}
            />
            <span>Zapisz dla wszystkich moich aplikacji</span>
          </label>
          <div className="record-actions">
            <Button type="submit">Zapisz gotowość</Button>
          </div>
        </form>
      ) : (
        <div className="candidate-availability-display">
          <p>{availability || "Nie podano"}</p>
          {!readOnly && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShareAcrossApplications(false);
                setMessage("");
                setEditing(true);
              }}
            >
              Edytuj
            </Button>
          )}
        </div>
      )}
      <div className="candidate-availability-feedback" aria-live="polite">
        {message && (
          <p className="record-caption" role="status">
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
