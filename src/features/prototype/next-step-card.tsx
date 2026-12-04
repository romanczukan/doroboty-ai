import { useId, useLayoutEffect, useRef, useState } from "react";
import { usePostHog } from "@posthog/react";
import { CalendarDays, Check, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormSelect } from "@/components/ui/form-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { rejectionReasonLabel, type Application } from "./model";
import {
  currentWarsawDate,
  formatCompletedOn,
  formatNextStepDate,
  meetingInputFromInstant,
  meetingInputToInstant,
  nextStepInputSchema,
  nextStepKinds,
  nextStepLabel,
  nextStepLabels,
  validateCompletionDate,
} from "./next-steps";
import { nextStepStatus } from "./next-step-status";
import { usePrototype } from "./store";
import { TimePicker } from "./time-picker";

const messageDateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  dateStyle: "medium",
  timeStyle: "short",
});

const customNameError = "Podaj nazwę własnego kroku.";

type Draft = {
  kind: string;
  customLabel: string;
  date: string;
  time: string;
  comment: string;
};

function draftChanged(current: Draft, opened: Draft) {
  return (
    current.kind !== opened.kind ||
    current.customLabel.trim() !== opened.customLabel.trim() ||
    current.date !== opened.date ||
    current.time !== opened.time ||
    current.comment.trim() !== opened.comment.trim()
  );
}

export function NextStepCard({
  application,
  editable = false,
}: {
  application: Application;
  editable?: boolean;
}) {
  const { run } = usePrototype();
  const posthog = usePostHog();
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [kind, setKind] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [comment, setComment] = useState("");
  const [completedOn, setCompletedOn] = useState("");
  const [error, setError] = useState("");
  const [completionError, setCompletionError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [openedDraft, setOpenedDraft] = useState<Draft>({
    kind: "",
    customLabel: "",
    date: "",
    time: "",
    comment: "",
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const completeTriggerRef = useRef<HTMLButtonElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const completedOnRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLButtonElement>(null);
  const customLabelRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusAfter = useRef<
    "kind" | "date" | "time" | "trigger" | "completeDate" | "completeTrigger" | "heading" | null
  >(null);
  const focusCustomLabel = useRef(false);
  const step = application.nextStep;
  const rejectionReason =
    application.stage === "rejected" ? (application.events.at(-1)?.closeReason ?? null) : null;
  const status = nextStepStatus(application);
  const { terminal, completed } = status;
  const hasChanges =
    editing && !terminal && draftChanged({ kind, customLabel, date, time, comment }, openedDraft);
  const lastUpdate = application.nextStepUpdates.at(-1);
  const previous =
    lastUpdate?.reason === "updated" &&
    lastUpdate.before?.kind === step?.kind &&
    lastUpdate.before?.scheduledFor !== step?.scheduledFor
      ? lastUpdate.before
      : null;
  const messages = [
    ...application.events.map(({ at, publicComment }) => ({ at, comment: publicComment ?? "" })),
    ...application.nextStepUpdates.map(({ at, comment: text }) => ({ at, comment: text })),
  ]
    .filter((message) => message.comment)
    .sort((a, b) => a.at.localeCompare(b.at));
  const message = messages.at(-1);

  useLayoutEffect(() => {
    const target = focusAfter.current;
    if (target === "date") dateRef.current?.focus();
    if (target === "completeDate") completedOnRef.current?.focus();
    if (target === "time") timeRef.current?.focus();
    if (target === "kind") document.getElementById(`${id}-kind`)?.focus();
    if (target === "trigger") triggerRef.current?.focus();
    if (target === "completeTrigger") completeTriggerRef.current?.focus();
    if (target === "heading") headingRef.current?.focus();
    focusAfter.current = null;
  }, [editing, completing, id]);

  useLayoutEffect(() => {
    if (focusCustomLabel.current && kind === "custom") {
      customLabelRef.current?.focus();
      focusCustomLabel.current = false;
    }
  }, [kind]);

  function edit() {
    setCompleting(false);
    setCompletionError("");
    const values = step?.scheduledFor
      ? step.kind === "feedback"
        ? { date: step.scheduledFor, time: "" }
        : {
            date: meetingInputFromInstant(step.scheduledFor).slice(0, 10),
            time: meetingInputFromInstant(step.scheduledFor).slice(11, 16),
          }
      : { date: "", time: "" };
    const opened: Draft = {
      kind: step?.kind ?? "",
      customLabel: step?.kind === "custom" ? step.label : "",
      ...values,
      comment: "",
    };
    setKind(opened.kind);
    setCustomLabel(opened.customLabel);
    setDate(opened.date);
    setTime(opened.time);
    setComment("");
    setOpenedDraft(opened);
    setError("");
    setAnnouncement("");
    focusAfter.current = step ? "date" : "kind";
    setEditing(true);
  }

  function startCompletion() {
    setEditing(false);
    setError("");
    setCompletionError("");
    setCompletedOn(currentWarsawDate());
    focusAfter.current = "completeDate";
    setCompleting(true);
  }

  return (
    <section className="next-step-card" aria-labelledby={`${id}-heading`}>
      <div className="next-step-card-heading">
        <h2 id={`${id}-heading`} ref={headingRef} tabIndex={-1}>
          Kolejne kroki
        </h2>
        {editable && (
          <span className="next-step-badge" data-incomplete={status.incomplete}>
            {status.label}
          </span>
        )}
      </div>
      <h3>
        {terminal
          ? "Brak kolejnych działań"
          : step
            ? nextStepLabel(step)
            : completed
              ? nextStepLabel(completed.step)
              : editable
                ? "Nie ustalono kolejnego kroku"
                : "Czekamy na ustalenie kolejnego kroku"}
      </h3>
      {terminal ? (
        <>
          <p className="record-caption">
            {application.stage === "withdrawn"
              ? "Aplikacja została wycofana."
              : "Proces rekrutacyjny został zakończony."}
          </p>
          {rejectionReason && (
            <p className="record-caption">
              Powód zakończenia: {rejectionReasonLabel(rejectionReason)}
            </p>
          )}
        </>
      ) : completed ? (
        <p className="next-step-date next-step-completed">
          <Check aria-hidden="true" size={18} />
          <span>
            Zrealizowano: <time dateTime={completed.on}>{formatCompletedOn(completed.on)}</time>
          </span>
        </p>
      ) : step ? (
        <>
          <p className="next-step-date">
            <CalendarDays aria-hidden="true" size={18} />
            {step.scheduledFor ? (
              <time dateTime={step.scheduledFor}>{formatNextStepDate(step)}</time>
            ) : (
              <span>Termin nie został jeszcze ustalony.</span>
            )}
          </p>
          {step.scheduledFor && (
            <p className="record-caption">
              {step.kind === "feedback"
                ? "Termin przekazania feedbacku po rozmowie."
                : "Godzina w Polsce (Europe/Warsaw)."}
            </p>
          )}
        </>
      ) : !editable ? (
        <p className="record-caption">Rekruter nie podał jeszcze kroku ani terminu.</p>
      ) : null}
      {!terminal && editable && (!step || !step.scheduledFor) && (
        <p className="next-step-warning">
          <CircleAlert aria-hidden="true" size={18} />
          <span>
            {step
              ? "Brakuje terminu. Uzupełnij datę kolejnego kroku."
              : "Ustal, co wydarzy się dalej i kiedy."}
          </span>
        </p>
      )}
      {!terminal && previous?.scheduledFor && (
        <p className="next-step-previous">
          Poprzedni termin: <s>{formatNextStepDate(previous)}</s>
        </p>
      )}
      {message && (
        <div className="next-step-message">
          <p className="record-caption">
            {editable ? "Ostatni komentarz dla kandydata" : "Ostatnia wiadomość od pracodawcy"} ·{" "}
            <time dateTime={message.at}>{messageDateFormat.format(new Date(message.at))}</time>
          </p>
          <p>{message.comment}</p>
        </div>
      )}
      {!terminal && editable && !editing && !completing && (
        <div className="record-actions">
          <Button ref={triggerRef} onClick={edit}>
            {!step
              ? "Ustal kolejny krok"
              : !step.scheduledFor
                ? "Uzupełnij termin"
                : "Zmień ustalenia"}
          </Button>
          {step && (
            <Button ref={completeTriggerRef} variant="outline" onClick={startCompletion}>
              Krok zrealizowany
            </Button>
          )}
        </div>
      )}
      {!terminal && editable && editing && (
        <form
          className="next-step-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (step && !hasChanges) return;
            setError("");
            try {
              if (!kind) {
                setError("Wybierz kolejny krok.");
                return;
              }
              if (kind === "custom" && !customLabel.trim()) {
                setError(customNameError);
                customLabelRef.current?.focus();
                return;
              }
              if (kind !== "feedback" && !date && time) {
                setError("Podaj datę.");
                dateRef.current?.focus();
                return;
              }
              if (kind !== "feedback" && date && !time) {
                setError("Podaj godzinę.");
                timeRef.current?.focus();
                return;
              }
              const scheduledFor = date
                ? kind === "feedback"
                  ? date
                  : meetingInputToInstant(`${date}T${time}`)
                : null;
              const input = nextStepInputSchema.safeParse({
                step:
                  kind === "custom"
                    ? { kind, label: customLabel, scheduledFor }
                    : { kind, scheduledFor },
                comment,
              });
              if (!input.success) {
                setError(
                  "Sprawdź krok, jego nazwę, termin i długość komentarza (maksymalnie 2000 znaków).",
                );
                return;
              }
              if (run({ type: "next_step", applicationId: application.id, ...input.data })) {
                posthog.capture("application_next_step_saved", {
                  next_step_kind: input.data.step.kind,
                  has_scheduled_date: Boolean(input.data.step.scheduledFor),
                });
                focusAfter.current = "heading";
                setEditing(false);
                setAnnouncement(
                  "Zapisano ustalenia. Kandydat widzi aktualny krok i termin" +
                    (comment.trim() ? " oraz komentarz." : "."),
                );
              }
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "Sprawdź termin spotkania.");
            }
          }}
        >
          <div className="next-step-fields">
            <div>
              <label htmlFor={`${id}-kind`}>Kolejny krok</label>
              <FormSelect
                id={`${id}-kind`}
                value={kind}
                options={[
                  ...nextStepKinds.map((value) => ({ value, label: nextStepLabels[value] })),
                  { value: "custom", label: "Własny krok…" },
                ]}
                placeholder="Wybierz kolejny krok"
                onValueChange={(value) => {
                  if ((value === "feedback") !== (kind === "feedback")) {
                    setDate("");
                    setTime("");
                  }
                  if (
                    error === customNameError ||
                    error === "Podaj datę." ||
                    error === "Podaj godzinę."
                  )
                    setError("");
                  focusCustomLabel.current = value === "custom";
                  setKind(value);
                }}
              />
              {kind === "custom" && (
                <div className="next-step-custom">
                  <label htmlFor={`${id}-custom-label`}>Nazwa własnego kroku</label>
                  <Input
                    ref={customLabelRef}
                    id={`${id}-custom-label`}
                    value={customLabel}
                    maxLength={100}
                    aria-invalid={error === customNameError}
                    aria-describedby={`${id}-custom-hint${error === customNameError ? ` ${id}-custom-error` : ""}`}
                    onChange={(event) => {
                      setCustomLabel(event.target.value);
                      if (error === customNameError && event.target.value.trim()) setError("");
                    }}
                    placeholder="Np. Zadanie rekrutacyjne"
                  />
                  <p id={`${id}-custom-hint`} className="record-caption">
                    Kandydat zobaczy tę nazwę. Maksymalnie 100 znaków.
                  </p>
                  {error === customNameError && (
                    <p className="next-step-error" id={`${id}-custom-error`} role="alert">
                      {error}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div>
              {kind === "feedback" ? (
                <>
                  <label htmlFor={`${id}-date`}>
                    Termin przekazania feedbacku{" "}
                    <span className="record-caption">(opcjonalnie)</span>
                  </label>
                  <Input
                    ref={dateRef}
                    id={`${id}-date`}
                    type="date"
                    value={date}
                    aria-describedby={`${id}-date-hint${error && error !== customNameError ? ` ${id}-error` : ""}`}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </>
              ) : (
                <div className="next-step-datetime">
                  <div>
                    <label htmlFor={`${id}-date`}>
                      {kind === "custom"
                        ? "Data"
                        : kind === "contact"
                          ? "Data kontaktu"
                          : "Data spotkania"}{" "}
                      <span className="record-caption">(opcjonalnie)</span>
                    </label>
                    <Input
                      ref={dateRef}
                      id={`${id}-date`}
                      type="date"
                      value={date}
                      aria-describedby={`${id}-date-hint${error && error !== customNameError ? ` ${id}-error` : ""}`}
                      onChange={(event) => {
                        setDate(event.target.value);
                        if (error === "Podaj datę." && event.target.value) setError("");
                      }}
                    />
                  </div>
                  <div>
                    <TimePicker
                      id={`${id}-time`}
                      value={time}
                      triggerRef={timeRef}
                      describedBy={`${id}-date-hint${error && error !== customNameError ? ` ${id}-error` : ""}`}
                      invalid={Boolean(error && error !== customNameError)}
                      onChange={(nextTime) => {
                        setTime(nextTime);
                        if (error === "Podaj godzinę." && nextTime) setError("");
                      }}
                    />
                  </div>
                </div>
              )}
              <p id={`${id}-date-hint`} className="record-caption">
                {kind === "feedback" ? (
                  <>
                    Dzień, do którego kandydat otrzyma feedback. Bez daty krok pozostanie do
                    uzupełnienia.
                  </>
                ) : (
                  <>
                    Podaj godzinę w Polsce (Europe/Warsaw). Bez daty i godziny krok pozostanie do
                    uzupełnienia.
                  </>
                )}
              </p>
            </div>
          </div>
          <label htmlFor={`${id}-comment`}>
            Komentarz dla kandydata <span className="record-caption">(opcjonalnie)</span>
          </label>
          <p className="record-caption" id={`${id}-comment-hint`}>
            Kandydat zobaczy ten komentarz po zapisaniu ustaleń.
          </p>
          <Textarea
            id={`${id}-comment`}
            aria-describedby={`${id}-comment-hint`}
            maxLength={2000}
            rows={3}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Co chcesz przekazać kandydatowi?"
          />
          {error && error !== customNameError && (
            <p className="next-step-error" id={`${id}-error`} role="alert">
              {error}
            </p>
          )}
          <div className="record-actions">
            {(!step || hasChanges) && <Button type="submit">Zapisz i przekaż kandydatowi</Button>}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                focusAfter.current = "trigger";
                setEditing(false);
                setError("");
              }}
            >
              Anuluj
            </Button>
          </div>
        </form>
      )}
      {!terminal && editable && completing && step && (
        <form
          className="next-step-form next-step-completion-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setCompletionError("");
            const problem = validateCompletionDate(completedOn);
            if (problem) {
              setCompletionError(problem);
              completedOnRef.current?.focus();
              return;
            }
            if (
              run({
                type: "complete_step",
                applicationId: application.id,
                completedOn,
              })
            ) {
              posthog.capture("application_next_step_completed", {
                next_step_kind: step.kind,
              });
              focusAfter.current = "heading";
              setCompleting(false);
              setAnnouncement("Oznaczono krok jako zrealizowany. Możesz ustalić kolejny krok.");
            }
          }}
        >
          <div>
            <label htmlFor={`${id}-completed-on`}>Kiedy krok został zrealizowany?</label>
            <Input
              ref={completedOnRef}
              id={`${id}-completed-on`}
              type="date"
              value={completedOn}
              max={currentWarsawDate()}
              aria-invalid={Boolean(completionError)}
              aria-describedby={`${id}-completed-on-hint${completionError ? ` ${id}-completed-on-error` : ""}`}
              onChange={(event) => {
                setCompletedOn(event.target.value);
                if (completionError) setCompletionError("");
              }}
            />
            <p id={`${id}-completed-on-hint`} className="record-caption">
              Podaj datę w Polsce (Europe/Warsaw). Nie może być w przyszłości.
            </p>
          </div>
          {completionError && (
            <p className="next-step-error" id={`${id}-completed-on-error`} role="alert">
              {completionError}
            </p>
          )}
          <div className="record-actions">
            <Button type="submit">Zapisz realizację</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                focusAfter.current = "completeTrigger";
                setCompleting(false);
                setCompletionError("");
              }}
            >
              Anuluj
            </Button>
          </div>
        </form>
      )}
      {editable && (
        <p className="record-caption next-step-announcement" role="status">
          {announcement}
        </p>
      )}
    </section>
  );
}
