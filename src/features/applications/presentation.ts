export const applicationStatusLabels = {
  submitted: "Aplikacja wysłana",
  in_progress: "W procesie",
  rejected: "Proces zakończony",
  withdrawn: "Wycofana",
  hired: "Zatrudnienie",
} as const;

export const applicationStageLabels = {
  submitted: "Aplikacja wysłana",
  rejected: "Proces zakończony",
  withdrawn: "Aplikacja wycofana",
  hired: "Zatrudnienie",
} as const;

export type ApplicationStatus = keyof typeof applicationStatusLabels;

export function applicationStatusLabel(status: string) {
  return applicationStatusLabels[status as ApplicationStatus] ?? "Status nieznany";
}

export const applicationStatusDescriptions: Record<string, string> = {
  submitted: "Pracodawca otrzymał aplikację. Na tym etapie nie musisz nic robić.",
  in_progress: "Pracodawca prowadzi proces i ustalił kolejny krok.",
  rejected: "Pracodawca zakończył proces dla tej aplikacji.",
  withdrawn: "Aplikacja została przez Ciebie wycofana i nie bierze już udziału w procesie.",
  hired: "Proces zakończył się zatrudnieniem.",
};

export function applicationStatusDescription(status: string) {
  return applicationStatusDescriptions[status] ?? "Status aplikacji został zaktualizowany.";
}

export function applicationStageLabel(stage: string) {
  return applicationStageLabels[stage as keyof typeof applicationStageLabels] ?? "Zmiana etapu";
}

export function applicationStatusClass(status: string) {
  if (status === "hired") {
    return "bg-[var(--gui-success-transparent)] text-[var(--gui-text)]";
  }
  if (status === "rejected" || status === "withdrawn") {
    return "bg-[var(--gui-error-transparent)] text-[var(--gui-text)]";
  }
  if (status === "in_progress") {
    return "bg-[var(--gui-color-1-transparent)] text-[var(--gui-text)]";
  }
  return "bg-secondary text-secondary-foreground";
}
