import { useId, useRef, useState, type FormEvent } from "react";
import { usePostHog } from "@posthog/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { feedbackMaxLength, feedbackMessageMaxLength, type Application } from "./model";
import { usePrototype } from "./store";

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  dateStyle: "medium",
});

function FeedbackDate({ value }: { value: string }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

/** Compact role-aware feedback status shown on the applications list. */
export function FeedbackSummary({
  application,
  audience,
}: {
  application: Application;
  audience: "candidate" | "employer";
}) {
  const id = useId();
  if (application.stage !== "rejected") return null;
  const feedback = application.feedback;
  const provided = Boolean(feedback?.providedAt);
  const requested = Boolean(feedback?.requestedAt);
  const employer = audience === "employer";
  return (
    <aside
      className="application-next-step-panel application-feedback-panel"
      aria-labelledby={`${id}-heading`}
      data-feedback-status={provided ? "provided" : requested ? "requested" : "missing"}
    >
      <h3 id={`${id}-heading`}>Feedback po odrzuceniu</h3>
      <span className="next-step-badge" data-incomplete={!provided}>
        {provided
          ? "Feedback wystawiony"
          : requested
            ? employer
              ? "Prośba kandydata"
              : "Poproszono o feedback"
            : employer
              ? "Feedback do wystawienia"
              : "Możesz poprosić o feedback"}
      </span>
      <p>
        {provided
          ? employer
            ? "Feedback jest widoczny dla kandydata w historii procesu."
            : "Rekruter wystawił feedback. Otwórz aplikację, aby go przeczytać."
          : requested
            ? employer
              ? "Kandydat poprosił o feedback. Otwórz aplikację, aby go wystawić."
              : "Rekruter zobaczy Twoją prośbę i uzupełni feedback."
            : employer
              ? "Otwórz aplikację, aby wystawić feedback po zakończeniu procesu."
              : "Otwórz aplikację, aby poprosić rekrutera o feedback."}
      </p>
    </aside>
  );
}

export function CandidateFeedback({ application }: { application: Application }) {
  const { run, error: storeError, clearError } = usePrototype();
  const posthog = usePostHog();
  const id = useId();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  if (application.stage !== "rejected") return null;
  const feedback = application.feedback;

  function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    clearError();
    if (run({ type: "request_feedback", applicationId: application.id, message })) {
      posthog.capture("feedback_requested", { has_message: Boolean(message.trim()) });
      setMessage("");
      setAnnouncement("Prośba o feedback została wysłana.");
      headingRef.current?.focus();
    }
  }

  return (
    <section className="next-step-card rejection-feedback" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} ref={headingRef} tabIndex={-1}>
        Feedback po odrzuceniu
      </h2>
      {feedback?.providedAt ? (
        <>
          <p className="record-caption rejection-feedback-meta">
            Wystawiono <FeedbackDate value={feedback.providedAt} />.
          </p>
          <p className="rejection-feedback-text">{feedback.text}</p>
        </>
      ) : feedback?.requestedAt ? (
        <>
          <p className="rejection-feedback-meta">
            Poproszono o feedback <FeedbackDate value={feedback.requestedAt} />.
          </p>
          <p className="record-caption">
            Rekruter zobaczy Twoją prośbę i uzupełni feedback po zakończeniu procesu.
          </p>
          {feedback.requestMessage && (
            <p className="rejection-feedback-request">{feedback.requestMessage}</p>
          )}
        </>
      ) : (
        <>
          <p>
            Proces został zakończony bez feedbacku. Możesz poprosić rekrutera o krótkie podsumowanie
            i wskazówki do dalszego rozwoju.
          </p>
          <form className="rejection-feedback-form" noValidate onSubmit={request}>
            <label htmlFor={`${id}-message`}>
              Wiadomość do rekrutera <span className="record-caption">(opcjonalnie)</span>
            </label>
            <p className="record-caption" id={`${id}-message-hint`}>
              Maksymalnie {feedbackMessageMaxLength} znaków. Zobaczysz ją w historii procesu.
            </p>
            <Textarea
              id={`${id}-message`}
              aria-describedby={`${id}-message-hint`}
              maxLength={feedbackMessageMaxLength}
              rows={3}
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setError("");
              }}
              placeholder="Np. Proszę o informację, które obszary warto rozwinąć."
            />
            {(error || storeError) && (
              <p className="error-message" role="alert">
                {error || storeError}
              </p>
            )}
            <div className="rejection-feedback-actions">
              <Button type="submit">Poproś o feedback</Button>
            </div>
          </form>
        </>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}

export function EmployerFeedback({ application }: { application: Application }) {
  const { run, error: storeError, clearError } = usePrototype();
  const posthog = usePostHog();
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  if (application.stage !== "rejected") return null;
  const feedback = application.feedback;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    clearError();
    if (!text.trim()) {
      setError("Wpisz treść feedbacku.");
      return;
    }
    if (
      run({
        type: "provide_feedback",
        applicationId: application.id,
        text,
      })
    ) {
      posthog.capture("feedback_provided", { source: "detail" });
      setText("");
      setAnnouncement("Feedback został wystawiony.");
      headingRef.current?.focus();
    }
  }

  return (
    <section className="next-step-card rejection-feedback" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} ref={headingRef} tabIndex={-1}>
        Feedback po odrzuceniu
      </h2>
      {feedback?.providedAt ? (
        <>
          <p className="record-caption rejection-feedback-meta">
            Wystawiono <FeedbackDate value={feedback.providedAt} />.
          </p>
          <p className="rejection-feedback-text">{feedback.text}</p>
        </>
      ) : (
        <>
          {feedback?.requestedAt ? (
            <>
              <p className="rejection-feedback-meta">
                Prośba kandydata <FeedbackDate value={feedback.requestedAt} />.
              </p>
              {feedback.requestMessage && (
                <p className="rejection-feedback-request">{feedback.requestMessage}</p>
              )}
            </>
          ) : (
            <p className="record-caption">Możesz wystawić feedback także bez prośby kandydata.</p>
          )}
          <form className="rejection-feedback-form" noValidate onSubmit={submit}>
            <label htmlFor={`${id}-text`}>Treść feedbacku</label>
            <p className="record-caption" id={`${id}-text-hint`}>
              Feedback zobaczy kandydat w historii procesu. Maksymalnie {feedbackMaxLength} znaków.
            </p>
            <Textarea
              id={`${id}-text`}
              aria-describedby={`${id}-text-hint`}
              maxLength={feedbackMaxLength}
              rows={5}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setError("");
              }}
              placeholder="Co warto, żeby kandydat wiedział na przyszłość?"
            />
            <p className="record-caption">Pozostało: {feedbackMaxLength - text.length}</p>
            {(error || storeError) && (
              <p className="error-message" role="alert">
                {error || storeError}
              </p>
            )}
            <div className="rejection-feedback-actions">
              <Button type="submit">Wyślij feedback</Button>
            </div>
          </form>
        </>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}
