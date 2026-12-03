import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Popover } from "@base-ui/react/popover";
import { Clock } from "lucide-react";

const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));
const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));

export function TimePicker({
  id,
  value,
  onChange,
  describedBy,
  invalid,
  triggerRef,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  describedBy?: string;
  invalid?: boolean;
  triggerRef?: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const hourListRef = useRef<HTMLDivElement>(null);
  const minuteListRef = useRef<HTMLDivElement>(null);
  const hour = value.slice(0, 2);
  const minute = value.slice(3, 5);

  useLayoutEffect(() => {
    if (!open) return;
    for (const list of [hourListRef.current, minuteListRef.current]) {
      const selected = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!list || !selected) continue;
      list.scrollTop = selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2;
    }
  }, [open]);

  return (
    <div className="time-picker">
      <label htmlFor={id} className="time-picker-label">
        Godzina
      </label>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          ref={triggerRef}
          id={id}
          className="time-picker-trigger"
          aria-label={`Godzina: ${value || "nie wybrano"}`}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
        >
          <span aria-hidden="true" data-placeholder={!value}>
            {value || "--:--"}
          </span>
          <Clock aria-hidden="true" size={18} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={6} align="start" className="z-50">
            <Popover.Popup className="time-picker-popup">
              <Popover.Title className="sr-only">Wybierz godzinę</Popover.Title>
              <div className="time-picker-columns">
                <div>
                  <p className="time-picker-caption">Godzina</p>
                  <div
                    ref={hourListRef}
                    className="time-picker-list"
                    role="group"
                    aria-label="Godzina"
                  >
                    {hours.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className="time-picker-option"
                        aria-pressed={hour === option}
                        onClick={() => onChange(`${option}:${minute || "00"}`)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="time-picker-caption">Minuty</p>
                  <div
                    ref={minuteListRef}
                    className="time-picker-list"
                    role="group"
                    aria-label="Minuty"
                  >
                    {minutes.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className="time-picker-option"
                        aria-pressed={minute === option}
                        disabled={!hour}
                        onClick={() => onChange(`${hour}:${option}`)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="time-picker-actions">
                <button
                  type="button"
                  className="time-picker-action"
                  onClick={() => onChange("")}
                  disabled={!value}
                >
                  Wyczyść
                </button>
                <Popover.Close className="time-picker-action time-picker-done">
                  Gotowe
                </Popover.Close>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
