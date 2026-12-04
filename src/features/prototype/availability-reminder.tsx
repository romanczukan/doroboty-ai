import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import type { Application } from "./model";

/** Links a card to the candidate availability section of its detail. */
export function AvailabilityReminder({ application }: { application: Application }) {
  return (
    <Link
      className="application-availability-reminder"
      to={`/app/aplikacje/${application.id}?gotowosc=1`}
    >
      <span>Pomóż rekruterowi i określ swoją gotowość do pracy</span>
      <ArrowRight aria-hidden="true" focusable="false" />
    </Link>
  );
}
