import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  feedbackMaxLength,
  rejectionReasonMaxLength,
  rejectionReasonOptions,
  rejectionReasonSchema,
  type RejectionReason,
  type RejectionReasonKind,
} from "./model";

export function EndProcessDialog({
  decision,
  error,
  onOpenChange,
  onConfirm,
}: {
  decision: "hired" | "rejected" | null;
  error?: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: RejectionReason | null, feedback: string) => void;
}) {
  const id = useId();
  const firstReasonRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [kind, setKind] = useState<RejectionReasonKind | "">("");
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState("");
  const [localError, setLocalError] = useState("");
  const rejected = decision === "rejected";

  useEffect(() => {
    if (decision) {
      setKind("");
      setText("");
      setFeedback("");
      setLocalError("");
    }
  }, [decision]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision) return;
    setLocalError("");
    if (decision === "hired") {
      onConfirm(null, "");
      return;
    }
    if (!kind) {
      setLocalError("Wybierz powód zakończenia.");
      return;
    }
    const parsed = rejectionReasonSchema.safeParse({ kind, text });
    if (!parsed.success) {
      setLocalError(parsed.error.issues[0]?.message ?? "Sprawdź powód zakończenia.");
      return;
    }
    onConfirm(parsed.data, feedback.trim());
  }

  return (
    <Dialog open={decision !== null} onOpenChange={onOpenChange}>
      <DialogContent
        className="end-process-dialog sm:max-w-lg"
        initialFocus={rejected ? firstReasonRef : confirmRef}
      >
        <form className="end-process-form" noValidate onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>
              {rejected ? "Zakończyć proces?" : "Potwierdzić zatrudnienie?"}
            </DialogTitle>
            <DialogDescription>
              {rejected
                ? "Wybierz powód zakończenia. Zobaczy go kandydat w historii procesu. Tej decyzji nie można później zmienić."
                : "Proces zakończy się zatrudnieniem. Tej decyzji nie można później zmienić."}
            </DialogDescription>
          </DialogHeader>
          {rejected && (
            <fieldset className="end-process-options">
              <legend>Powód zakończenia</legend>
              {rejectionReasonOptions.map((option, index) => (
                <label className="end-process-option" key={option.value}>
                  <input
                    ref={index === 0 ? firstReasonRef : undefined}
                    type="radio"
                    name={`${id}-reason`}
                    value={option.value}
                    checked={kind === option.value}
                    onChange={() => {
                      setKind(option.value);
                      setLocalError("");
                    }}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>
          )}
          {rejected && kind === "other" && (
            <div className="end-process-custom">
              <label htmlFor={`${id}-custom`}>Własny powód</label>
              <Input
                id={`${id}-custom`}
                value={text}
                maxLength={rejectionReasonMaxLength}
                aria-invalid={Boolean(localError && !text.trim())}
                aria-describedby={`${id}-custom-hint`}
                onChange={(event) => {
                  setText(event.target.value);
                  if (localError) setLocalError("");
                }}
              />
              <p id={`${id}-custom-hint`} className="record-caption">
                Maksymalnie {rejectionReasonMaxLength} znaków. Pozostało:{" "}
                {rejectionReasonMaxLength - text.length}.
              </p>
            </div>
          )}
          {rejected && (
            <div className="end-process-feedback">
              <label htmlFor={`${id}-feedback`}>
                Feedback dla kandydata <span className="record-caption">(opcjonalnie)</span>
              </label>
              <p className="record-caption" id={`${id}-feedback-hint`}>
                Kandydat zobaczy go po zakończeniu procesu. Możesz też uzupełnić feedback później.
              </p>
              <Textarea
                id={`${id}-feedback`}
                aria-describedby={`${id}-feedback-hint`}
                maxLength={feedbackMaxLength}
                rows={4}
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="Co chcesz przekazać kandydatowi?"
              />
              <p className="record-caption">Pozostało: {feedbackMaxLength - feedback.length}</p>
            </div>
          )}
          {localError || error ? (
            <p className="error-message" role="alert">
              {localError || error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Anuluj
            </Button>
            <Button ref={confirmRef} type="submit" variant={rejected ? "destructive" : "default"}>
              {rejected ? "Zakończ proces" : "Potwierdź zatrudnienie"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
