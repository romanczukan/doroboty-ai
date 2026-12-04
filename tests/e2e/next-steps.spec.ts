import { expect, test, type Page, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

const employerUrl = "/#/app/kandydaci/application-example";
const candidateUrl = "/#/app/aplikacje/application-example";
async function choose(page: Page, name: string, url: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
  await page.goto(url);
}
async function selectStep(page: Page, card: Locator, label: string) {
  await card.getByRole("combobox", { name: "Kolejny krok", exact: true }).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}
async function pickTime(page: Page, card: Locator, hour: string, minute: string) {
  await card.getByLabel(/^Godzina/).click();
  const picker = page.getByRole("dialog", { name: "Wybierz godzinę" });
  await picker
    .getByRole("group", { name: "Godzina" })
    .getByRole("button", { name: hour, exact: true })
    .click();
  await picker
    .getByRole("group", { name: "Minuty" })
    .getByRole("button", { name: minute, exact: true })
    .click();
  await picker.getByRole("button", { name: "Gotowe" }).click();
}
function card(page: Page) {
  return page.getByRole("region", { name: "Kolejne kroki", exact: true });
}

test("recruiter fills missing agreements, reschedules and shares public comments with the candidate", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await expect(page.locator(".record-stage")).toHaveText("Aplikacja wysłana");
  await expect(card(page)).toContainText("Do uzupełnienia");
  await page
    .getByLabel("Notatka rekrutacyjna (widoczna pracodawcy)")
    .fill("Prywatna uwaga pracodawcy.");
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await expect(card(page).getByRole("combobox")).toBeFocused();
  await selectStep(page, card(page), "Pierwsza rozmowa");
  await card(page)
    .getByLabel("Komentarz dla kandydata", { exact: false })
    .fill("Rozpoczęliśmy przegląd Twojej aplikacji.");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(
    card(page).getByRole("heading", { name: "Kolejne kroki", exact: true }),
  ).toBeFocused();
  await expect(card(page)).toContainText("Brakuje terminu.");
  await expect(page.getByLabel("Notatka rekrutacyjna (widoczna pracodawcy)")).toHaveValue(
    "Prywatna uwaga pracodawcy.",
  );
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await page.reload();
  await expect(card(page)).toContainText("Pierwsza rozmowa");
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await expect(card(page)).toContainText("Termin nie został jeszcze ustalony.");
  await expect(card(page)).toContainText("Rozpoczęliśmy przegląd Twojej aplikacji.");
  await expect(page.getByText("Prywatna uwaga pracodawcy.", { exact: true })).toHaveCount(0);
  await expect(card(page).getByRole("button")).toHaveCount(0);
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Uzupełnij termin" }).click();
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2026-11-17");
  await pickTime(page, card(page), "10", "00");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page)).toContainText("17 listopada 2026");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications[0].nextStep.scheduledFor,
      STORAGE_KEY,
    ),
  ).toBe("2026-11-17T09:00:00.000Z");
  await card(page).getByRole("button", { name: "Zmień ustalenia" }).click();
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2026-11-18");
  await pickTime(page, card(page), "11", "30");
  await card(page)
    .getByLabel("Komentarz dla kandydata", { exact: false })
    .fill("Przepraszam za zmianę. Porozmawiamy w środę o 11:30.");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await page.screenshot({ path: "artifacts/next-steps/rescheduled-employer.png", fullPage: true });
  await choose(page, "Marek Nowak", candidateUrl);
  await page.reload();
  await expect(card(page)).toContainText("18 listopada 2026");
  await expect(card(page).locator("s")).toContainText("17 listopada 2026");
  await expect(card(page)).toContainText("Przepraszam za zmianę.");
  await expect(page.getByText("Prywatna uwaga pracodawcy.", { exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "artifacts/next-steps/rescheduled-candidate-mobile.png",
    fullPage: true,
  });
});

test("recruiter marks a planned step complete and both roles see its result", async ({ page }) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Pierwsza rozmowa");
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2027-01-20");
  await pickTime(page, card(page), "10", "00");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page)).toContainText("Zmień ustalenia");
  const completeTrigger = card(page).getByRole("button", { name: "Krok zrealizowany" });
  await completeTrigger.click();
  const completedOn = card(page).getByLabel("Kiedy krok został zrealizowany?");
  await expect(completedOn).toBeFocused();
  await card(page).getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(completeTrigger).toBeFocused();
  await completeTrigger.click();
  await expect(completedOn).toBeFocused();
  await completedOn.fill("2099-01-01");
  await card(page).getByRole("button", { name: "Zapisz realizację" }).click();
  await expect(card(page).getByRole("alert")).toHaveText(
    "Data realizacji nie może być w przyszłości.",
  );
  await expect(completedOn).toBeFocused();
  await completedOn.fill("2020-01-15");
  await card(page).getByRole("button", { name: "Zapisz realizację" }).click();
  await expect(card(page)).toContainText("Pierwsza rozmowa");
  await expect(card(page)).toContainText("Zrealizowano: 15 stycznia 2020");
  await expect(card(page)).toContainText("Zrealizowano");
  await expect(card(page).getByRole("button", { name: "Krok zrealizowany" })).toHaveCount(0);
  await expect(card(page).getByRole("button", { name: "Ustal kolejny krok" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kolejne kroki", exact: true })).toBeFocused();
  await page.screenshot({
    path: "artifacts/step-completed/employer-completed.png",
    fullPage: true,
  });
  await expect(
    page.getByRole("region", { name: "Historia procesu" }).getByText("Krok zrealizowany"),
  ).toBeVisible();
  await expect(
    page.getByText("Pierwsza rozmowa · 15 stycznia 2020", { exact: true }),
  ).toBeVisible();

  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("Pierwsza rozmowa");
  await expect(card(page)).toContainText("Zrealizowano: 15 stycznia 2020");
  await expect(card(page).getByRole("button")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Historia procesu" }).getByText("Krok zrealizowany"),
  ).toBeVisible();
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  const accessibility = await new AxeBuilder({ page }).include(".recruiting-record").analyze();
  expect(accessibility.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "artifacts/step-completed/candidate-completed-mobile.png",
    fullPage: true,
  });

  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Przekazanie feedbacku");
  await card(page).getByLabel("Termin przekazania feedbacku", { exact: false }).fill("2027-01-27");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page)).toContainText("Przekazanie feedbacku");
  await expect(
    page.getByRole("region", { name: "Historia procesu" }).getByText("Krok zrealizowany"),
  ).toBeVisible();
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("Do 27 stycznia 2027");
});

test("recruiter can only cancel an unchanged next-step edit", async ({ page }) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Pierwsza rozmowa");
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2027-02-10");
  await pickTime(page, card(page), "09", "00");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  const updatesBefore = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).applications[0].nextStepUpdates.length,
    STORAGE_KEY,
  );

  await card(page).getByRole("button", { name: "Zmień ustalenia" }).click();
  const save = card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" });
  await expect(save).toHaveCount(0);
  await expect(card(page).getByRole("button", { name: "Anuluj", exact: true })).toBeVisible();

  const date = card(page).getByLabel("Data spotkania", { exact: false });
  await date.fill("2027-02-11");
  await expect(save).toBeVisible();
  await date.fill("2027-02-10");
  await expect(save).toHaveCount(0);

  const comment = card(page).getByLabel("Komentarz dla kandydata", { exact: false });
  await comment.fill("Nowa wiadomość.");
  await expect(save).toBeVisible();
  await comment.fill("   ");
  await expect(save).toHaveCount(0);

  await card(page).getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(card(page)).toContainText("10 lutego 2027");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications[0].nextStepUpdates.length,
      STORAGE_KEY,
    ),
  ).toBe(updatesBefore);
});

test("recruiter plans a contact attempt with its own date label", async ({ page }) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Próba kontaktu");
  const contactDate = card(page).getByLabel("Data kontaktu", { exact: false });
  await expect(contactDate).toBeVisible();
  await contactDate.fill("2027-03-10");
  await pickTime(page, card(page), "10", "00");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page)).toContainText("Próba kontaktu");
  await expect(card(page)).toContainText("10 marca 2027");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications[0].nextStep,
      STORAGE_KEY,
    ),
  ).toMatchObject({ kind: "contact", scheduledFor: "2027-03-10T09:00:00.000Z" });

  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("Próba kontaktu");
  await expect(card(page)).toContainText("10 marca 2027");
  await expect(card(page)).toContainText("10:00");
  await expect(card(page).getByRole("button")).toHaveCount(0);
});

test("recruiter adds a custom next step and editing keeps its public name", async ({ page }) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await page
    .getByLabel("Notatka rekrutacyjna (widoczna pracodawcy)")
    .fill("Prywatna uwaga pracodawcy.");
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Własny krok…");
  const customName = card(page).getByLabel("Nazwa własnego kroku", { exact: true });
  await expect(customName).toBeFocused();
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page).getByRole("alert")).toHaveText("Podaj nazwę własnego kroku.");
  await expect(customName).toBeFocused();
  await customName.fill("  Zadanie rekrutacyjne  ");
  await card(page).getByLabel(/^Data/).fill("2026-11-26");
  await pickTime(page, card(page), "15", "00");
  await card(page)
    .getByLabel("Komentarz dla kandydata", { exact: false })
    .fill("Szczegóły zadania wysłałem mailem.");
  await page.screenshot({
    path: "artifacts/next-steps/custom-step-form-employer.png",
    fullPage: true,
  });
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page)).toContainText("Zadanie rekrutacyjne");
  await expect(card(page)).toContainText("26 listopada 2026");
  await page.screenshot({
    path: "artifacts/next-steps/custom-step-employer.png",
    fullPage: true,
  });
  await page.reload();
  await expect(card(page)).toContainText("Zadanie rekrutacyjne");
  await card(page).getByRole("button", { name: "Zmień ustalenia" }).click();
  await expect(card(page).getByLabel("Nazwa własnego kroku", { exact: true })).toHaveValue(
    "Zadanie rekrutacyjne",
  );
  await expect(card(page).getByLabel(/^Data/)).toHaveValue("2026-11-26");
  await expect(card(page).getByLabel(/^Godzina/)).toHaveText("15:00");
  await card(page).getByRole("button", { name: "Anuluj", exact: true }).click();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications[0].nextStep,
      STORAGE_KEY,
    ),
  ).toMatchObject({ kind: "custom", label: "Zadanie rekrutacyjne" });
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("Zadanie rekrutacyjne");
  await expect(card(page)).toContainText("26 listopada 2026");
  await expect(card(page)).toContainText("Szczegóły zadania wysłałem mailem.");
  await expect(page.getByText("Prywatna uwaga pracodawcy.", { exact: true })).toHaveCount(0);
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.screenshot({
    path: "artifacts/next-steps/custom-step-candidate-mobile.png",
    fullPage: true,
  });
  const accessibility = await new AxeBuilder({ page }).include(".recruiting-record").analyze();
  expect(accessibility.violations).toEqual([]);
});

test("completing a plan keeps the process in progress; feedback, technical evaluation and closing remain coherent", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Pierwsza rozmowa");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await card(page).getByRole("button", { name: "Krok zrealizowany" }).click();
  await card(page).getByRole("button", { name: "Zapisz realizację" }).click();
  await expect(card(page)).toContainText("Zrealizowano");
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await card(page).getByRole("button", { name: "Ustal kolejny krok" }).click();
  await selectStep(page, card(page), "Przekazanie feedbacku");
  await card(page).getByLabel("Termin przekazania feedbacku", { exact: false }).fill("2026-11-20");
  await card(page)
    .getByLabel("Komentarz dla kandydata", { exact: false })
    .fill("Do piątku wrócimy z feedbackiem.");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await expect(card(page)).toContainText("Do 20 listopada 2026");
  await expect(card(page)).toContainText("Do piątku wrócimy z feedbackiem.");
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await card(page).getByRole("button", { name: "Zmień ustalenia" }).click();
  await selectStep(page, card(page), "Ewaluacja techniczna");
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2026-11-24");
  await pickTime(page, card(page), "14", "00");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page)).toContainText("Ewaluacja techniczna");
  await expect(page.locator(".record-stage")).toHaveText("W procesie");
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("24 listopada 2026");
  await expect(card(page)).toContainText("14:00");
  await choose(page, "Karolina Wiśniewska", employerUrl);
  await page
    .getByLabel("Komentarz dla kandydata (opcjonalnie)", { exact: true })
    .fill("Dziękujemy za udział w procesie.");
  await page.getByRole("button", { name: "Proces zakończony", exact: true }).click();
  const rejectDialog = page.getByRole("dialog", { name: "Zakończyć proces?" });
  await rejectDialog
    .getByRole("radio", { name: "Brak możliwości kontynuowania rekrutacji" })
    .check();
  await rejectDialog.getByRole("button", { name: "Zakończ proces", exact: true }).click();
  await expect(page.locator(".record-stage")).toHaveText("Proces zakończony");
  await expect(card(page)).toContainText("Brak kolejnych działań");
  await expect(card(page)).toContainText(
    "Powód zakończenia: Brak możliwości kontynuowania rekrutacji",
  );
  await expect(card(page).getByRole("button")).toHaveCount(0);
  await expect(card(page).locator(".next-step-warning")).toHaveCount(0);
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("Dziękujemy za udział w procesie.");
  await expect(page.locator(".process-timeline")).toContainText(
    "Powód zakończenia: Brak możliwości kontynuowania rekrutacji",
  );
  await expect(card(page)).not.toContainText("24 listopada 2026");
});

test("ending the process requires confirmation and a visible reason", async ({ page }) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  const trigger = page.getByRole("button", { name: "Proces zakończony", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Zakończyć proces?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("radio", { name: "Kandydatura odrzucona" })).toBeFocused();
  await dialog.getByRole("button", { name: "Zakończ proces", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Wybierz powód zakończenia.");
  await dialog.getByRole("radio", { name: "Inne" }).check();
  const customReason = dialog.getByLabel("Własny powód", { exact: true });
  await expect(customReason).toHaveAttribute("maxlength", "50");
  await page.screenshot({
    path: "artifacts/end-process/reason-dialog-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "artifacts/end-process/reason-dialog-mobile.png",
  });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await dialog.getByRole("button", { name: "Zakończ proces", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Wpisz własny powód zakończenia.");
  await dialog.getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(trigger).toBeFocused();

  await trigger.click();
  const reopened = page.getByRole("dialog", { name: "Zakończyć proces?" });
  await reopened.getByRole("radio", { name: "Inne" }).check();
  await reopened.getByLabel("Własny powód", { exact: true }).fill("Zamknięcie budżetu");
  await reopened.getByRole("button", { name: "Zakończ proces", exact: true }).click();
  await expect(page.locator(".record-stage")).toHaveText("Proces zakończony");
  await expect(page.locator(".record-stage")).toBeFocused();
  await expect(card(page)).toContainText("Powód zakończenia: Inne: Zamknięcie budżetu");
  await expect(page.locator(".process-timeline")).toContainText(
    "Powód zakończenia: Inne: Zamknięcie budżetu",
  );
  await page.reload();
  await expect(page.locator(".process-timeline")).toContainText(
    "Powód zakończenia: Inne: Zamknięcie budżetu",
  );
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText("Powód zakończenia: Inne: Zamknięcie budżetu");
  await expect(page.locator(".process-timeline")).toContainText(
    "Powód zakończenia: Inne: Zamknięcie budżetu",
  );
});

test("planning supports keyboard, cancellation, validation, long comments and narrow screens", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska", employerUrl);
  const trigger = card(page).getByRole("button", { name: "Ustal kolejny krok" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(card(page).getByRole("combobox")).toBeFocused();
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page).getByRole("alert")).toHaveText("Wybierz kolejny krok.");
  await selectStep(page, card(page), "Pierwsza rozmowa");
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2026-03-29");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page).getByRole("alert")).toHaveText("Podaj godzinę.");
  await expect(card(page).getByLabel(/^Godzina/)).toBeFocused();
  await pickTime(page, card(page), "02", "30");
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await expect(card(page).getByRole("alert")).toContainText("zmiany czasu");
  await card(page).getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(trigger).toBeFocused();
  await expect(card(page)).toContainText("Nie ustalono kolejnego kroku");
  await trigger.click();
  await selectStep(page, card(page), "Ewaluacja techniczna");
  await card(page).getByLabel("Data spotkania", { exact: false }).fill("2026-11-24");
  await pickTime(page, card(page), "14", "00");
  const publicText = "DługiKomentarzBezSpacji".repeat(75);
  await card(page).getByLabel("Komentarz dla kandydata", { exact: false }).fill(publicText);
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  const editorAccessibility = await new AxeBuilder({ page }).include(".next-step-card").analyze();
  expect(editorAccessibility.violations).toEqual([]);
  await card(page).getByRole("button", { name: "Zapisz i przekaż kandydatowi" }).click();
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.screenshot({ path: "artifacts/next-steps/employer-desktop.png", fullPage: true });
  await choose(page, "Marek Nowak", candidateUrl);
  await expect(card(page)).toContainText(publicText);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.screenshot({ path: "artifacts/next-steps/candidate-mobile.png", fullPage: true });
  const accessibility = await new AxeBuilder({ page }).include(".recruiting-record").analyze();
  expect(accessibility.violations).toEqual([]);
});
