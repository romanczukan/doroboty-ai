# Next-step edit without changes

## Intent and acceptance criteria

Opening “Zmień ustalenia” and saving without touching the form must not append a new entry to the process history. While editing an existing next step, the save action is available only after the step, custom name, schedule or public comment differs from the values shown when the editor opened. With no difference, only “Anuluj” remains. An unchanged submission, including whitespace-only comments, is also ignored by the domain operation. Initial planning of a missing step keeps its current validation behavior.

## Results

- The editor records the values shown when it opens and compares kind, trimmed custom name, date, time and trimmed public comment against them.
- The save button renders only for a new step or a changed draft; submitting an unchanged edit is a no-op and appends nothing to `nextStepUpdates`.
- Unit coverage checks the unchanged and comment-only domain paths. A browser journey covers hiding the save action, revealing it after a date or comment change, hiding it again after reverting, cancellation and unchanged history.
