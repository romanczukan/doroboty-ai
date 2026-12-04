import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

const employerDetail = "/#/app/kandydaci/application-example";
const candidateDetail = "/#/app/aplikacje/application-example";
const employerList = "/#/app/kandydaci";
const candidateList = "/#/app/aplikacje";

async function choose(page: Page, name: string, url: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
  await page.goto(url);
}

async function reject(page: Page, reason: string, feedback?: string) {
  await page.getByRole("button", { name: "Proces zakończony", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Zakończyć proces?" });
  await dialog.getByRole("radio", { name: reason }).check();
  if (feedback !== undefined)
    await dialog.getByLabel("Feedback dla kandydata", { exact: false }).fill(feedback);
  await dialog.getByRole("button", { name: "Zakończ proces", exact: true }).click();
}

function feedbackRegion(page: Page) {
  return page.getByRole("region", { name: "Feedback po odrzuceniu", exact: true });
}

function listCard(page: Page) {
  return page.locator(".application-list-card").filter({ hasText: "AI Product Manager" });
}

test("recruiter can attach feedback to the rejection and the candidate reads it", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska", employerDetail);
  await reject(
    page,
    "Kandydatura odrzucona",
    "Dziękujemy za spotkanie. Warto poćwiczyć strukturę odpowiedzi.",
  );

  await expect(page.locator(".record-stage")).toHaveText("Proces zakończony");
  await expect(
    page.getByRole("heading", { name: "Gotowość do rozpoczęcia pracy", exact: true }),
  ).toBeVisible();
  await expect(feedbackRegion(page)).toContainText(
    "Dziękujemy za spotkanie. Warto poćwiczyć strukturę odpowiedzi.",
  );
  await expect(feedbackRegion(page).getByRole("button")).toHaveCount(0);
  await expect(page.locator(".process-timeline")).toContainText(
    "Dziękujemy za spotkanie. Warto poćwiczyć strukturę odpowiedzi.",
  );
  await page.reload();
  await expect(feedbackRegion(page)).toContainText("Dziękujemy za spotkanie.");
  await expect(page.locator(".process-timeline")).toContainText("Dziękujemy za spotkanie.");

  await choose(page, "Marek Nowak", candidateDetail);
  await expect(feedbackRegion(page)).toContainText("Dziękujemy za spotkanie.");
  await expect(feedbackRegion(page).getByRole("button")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Gotowość do rozpoczęcia pracy", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".candidate-availability-form")).toHaveCount(0);

  await choose(page, "Karolina Wiśniewska", employerList);
  await expect(listCard(page).locator(".application-stage")).toHaveText("Proces zakończony");
  await expect(listCard(page)).toContainText("Feedback wystawiony");
  await expect(listCard(page)).not.toContainText("Kolejne kroki");

  await choose(page, "Marek Nowak", candidateList);
  await expect(listCard(page)).toContainText("Feedback wystawiony");
  await expect(listCard(page)).not.toContainText("Kolejne kroki");
  await expect(
    listCard(page).getByText("Pomóż rekruterowi i określ swoją gotowość do pracy"),
  ).toHaveCount(0);

  const stored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).applications[0].feedback,
    STORAGE_KEY,
  );
  expect(stored).toMatchObject({
    requestedAt: null,
    requestMessage: "",
    text: "Dziękujemy za spotkanie. Warto poćwiczyć strukturę odpowiedzi.",
  });
  expect(stored.providedAt).toBeTruthy();

  await choose(page, "Marek Nowak", candidateDetail);
  const accessibility = await new AxeBuilder({ page }).include(".rejection-feedback").analyze();
  expect(accessibility.violations).toEqual([]);
});

test("candidate requests feedback and the recruiter handles it from the pending overview", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska", employerDetail);
  await reject(page, "Brak możliwości kontynuowania rekrutacji");

  await expect(feedbackRegion(page)).toContainText(
    "Możesz wystawić feedback także bez prośby kandydata.",
  );
  await expect(feedbackRegion(page).getByRole("button", { name: "Wyślij feedback" })).toBeVisible();
  await page.goto(employerList);
  await expect(listCard(page).locator(".application-stage")).toHaveText("Proces zakończony");
  await expect(listCard(page)).toContainText("Feedback po odrzuceniu");
  await expect(listCard(page)).toContainText("Feedback do wystawienia");
  await expect(listCard(page)).not.toContainText("Kolejne kroki");
  const overview = page.getByRole("region", { name: "Podsumowanie kolejnych kroków" });
  const feedbackList = overview.getByRole("region", {
    name: "Feedback do wystawienia",
    exact: true,
  });
  await expect(feedbackList.getByRole("listitem")).toHaveCount(1);
  await expect(feedbackList).toContainText("Odrzucono");
  // Leave the form without sending; the pending task remains available.
  await page.reload();
  await expect(feedbackList).toContainText("Marek Nowak");

  await choose(page, "Marek Nowak", candidateList);
  await expect(listCard(page)).toContainText("Możesz poprosić o feedback");
  await listCard(page).getByRole("link", { name: "AI Product Manager", exact: true }).click();
  const candidateFeedback = feedbackRegion(page);
  await expect(candidateFeedback).toContainText("Możesz poprosić rekrutera");
  const message = candidateFeedback.getByLabel("Wiadomość do rekrutera", { exact: false });
  await expect(message).toHaveAttribute("maxlength", "300");
  await message.fill("Proszę o informację, co mogę poprawić.");
  await candidateFeedback.getByRole("button", { name: "Poproś o feedback", exact: true }).click();
  await expect(candidateFeedback).toContainText("Poproszono o feedback");
  await expect(candidateFeedback).toContainText("Proszę o informację, co mogę poprawić.");
  await page.reload();
  await expect(candidateFeedback).toContainText("Poproszono o feedback");
  await expect(candidateFeedback.getByRole("button", { name: "Poproś o feedback" })).toHaveCount(0);

  await page.goto(candidateList);
  await expect(listCard(page)).toContainText("Poproszono o feedback");

  await choose(page, "Karolina Wiśniewska", employerList);
  const requestedOverview = page.getByRole("region", { name: "Podsumowanie kolejnych kroków" });
  const requestedList = requestedOverview.getByRole("region", {
    name: "Feedback do wystawienia",
    exact: true,
  });
  await expect(requestedList).toContainText("Prośba kandydata");
  await requestedList.getByRole("link").click();
  await expect(page).toHaveURL(/application-example/);

  const employerFeedback = feedbackRegion(page);
  await expect(employerFeedback).toContainText("Prośba kandydata");
  await expect(employerFeedback).toContainText("Proszę o informację, co mogę poprawić.");
  const feedbackText = employerFeedback.getByLabel("Treść feedbacku", { exact: true });
  await expect(feedbackText).toHaveAttribute("maxlength", "1000");
  await feedbackText.fill("Dobra analiza. Warto popracować nad strukturą odpowiedzi.");
  await employerFeedback.getByRole("button", { name: "Wyślij feedback", exact: true }).click();
  await expect(employerFeedback).toContainText(
    "Dobra analiza. Warto popracować nad strukturą odpowiedzi.",
  );
  await expect(employerFeedback.getByRole("button")).toHaveCount(0);
  const accessibility = await new AxeBuilder({ page }).include(".rejection-feedback").analyze();
  expect(accessibility.violations).toEqual([]);

  await page.goto(employerList);
  await expect(page.getByRole("region", { name: "Podsumowanie kolejnych kroków" })).toHaveCount(0);

  await choose(page, "Marek Nowak", candidateDetail);
  await expect(feedbackRegion(page)).toContainText(
    "Dobra analiza. Warto popracować nad strukturą odpowiedzi.",
  );
  await expect(
    page.getByRole("heading", { name: "Gotowość do rozpoczęcia pracy", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".process-timeline")).toContainText("Poproszono o feedback");
  await expect(page.locator(".process-timeline")).toContainText(
    "Dobra analiza. Warto popracować nad strukturą odpowiedzi.",
  );
  await expect(page.locator(".process-timeline")).toContainText(
    "Proszę o informację, co mogę poprawić.",
  );

  await page.goto(candidateList);
  await expect(listCard(page)).toContainText("Feedback wystawiony");

  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "artifacts/rejection-feedback/candidate-list-mobile.png",
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
