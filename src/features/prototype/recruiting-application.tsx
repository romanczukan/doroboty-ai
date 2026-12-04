import { useLayoutEffect, useRef, useState } from "react";
import { usePostHog } from "@posthog/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ApplicationRecord } from "./application-record";
import { nextStages, stageLabels, type Application, type RejectionReason } from "./model";
import { usePrototype } from "./store";
import { applicationHistory } from "./application-history";
import { NextStepCard } from "./next-step-card";
import { EndProcessDialog } from "./end-process-dialog";
import { EmployerFeedback } from "./rejection-feedback";

export function RecruitingApplication({ application }: { application: Application }) {
  const { state, run, error, clearError } = usePrototype();
  const posthog = usePostHog();
  const [note, setNote] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [decision, setDecision] = useState<"hired" | "rejected" | null>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const pendingFocus = useRef(false);
  const company = state.companies.find((item) => item.id === application.companyId);
  const availableStages = nextStages[application.stage];

  useLayoutEffect(() => {
    if (pendingFocus.current) {
      statusRef.current?.focus();
      pendingFocus.current = false;
    }
  }, [application.stage]);

  function confirmDecision(reason: RejectionReason | null, feedback: string) {
    if (!decision) return;
    if (
      run({
        type: "stage",
        applicationId: application.id,
        stage: decision,
        note,
        ...(decision === "rejected" ? { closeReason: reason ?? undefined, feedback } : {}),
      })
    ) {
      posthog.capture("application_stage_changed", {
        application_stage: decision,
        ...(decision === "rejected" && reason ? { close_reason: reason.kind } : {}),
      });
      if (decision === "rejected" && feedback.trim())
        posthog.capture("feedback_provided", { source: "rejection" });
      setNote("");
      setAnnouncement(`Zapisano etap: ${stageLabels[decision]}.`);
      pendingFocus.current = true;
      setDecision(null);
    }
  }

  return (
    <>
      <ApplicationRecord
        application={application}
        companyName={company?.name ?? ""}
        audience="employer"
        history={applicationHistory(application, "employer")}
        nextSteps={
          <>
            <NextStepCard
              key={`${application.id}-${application.stage}`}
              application={application}
              editable
            />
            <EmployerFeedback application={application} />
          </>
        }
        statusRef={statusRef}
        footer={
          availableStages.length > 0 ? (
            <>
              <p className="record-caption">Notatka zapisze się w historii po zmianie etapu.</p>
              <div className="record-actions">
                {availableStages.map((stage) => (
                  <Button
                    key={stage}
                    variant={stage === "rejected" ? "outline" : "default"}
                    onClick={() => {
                      if (stage !== "hired" && stage !== "rejected") return;
                      clearError();
                      setDecision(stage);
                    }}
                  >
                    {stageLabels[stage]}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <p className="record-caption">
              {stageLabels[application.stage]}. Brak kolejnych działań w tym procesie.
            </p>
          )
        }
      >
        {availableStages.length > 0 ? (
          <>
            <h3>
              <label htmlFor="recruiting-note">Notatka rekrutacyjna</label>
            </h3>
            <p className="record-caption" id="recruiting-note-hint">
              Widoczna tylko pracodawcy w tym scenariuszu.
            </p>
            <Textarea
              id="recruiting-note"
              aria-label="Notatka rekrutacyjna (widoczna pracodawcy)"
              aria-describedby="recruiting-note-hint"
              maxLength={12000}
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Co warto sprawdzić w rozmowie?"
            />
          </>
        ) : null}
      </ApplicationRecord>
      <EndProcessDialog
        decision={decision}
        error={error}
        onOpenChange={(open) => {
          if (!open) {
            setDecision(null);
            clearError();
          }
        }}
        onConfirm={confirmDecision}
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
