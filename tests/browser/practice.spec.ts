import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the checker is the default and native navigation supports Back, refresh and direct links", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "KYC Pause" });
  const checkTab = tabs.getByRole("link", { name: "Check a message" });
  const practiceTab = tabs.getByRole("link", { name: "Practice" });
  await expect(checkTab).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("textbox", { name: "Your message" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(checkTab).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(practiceTab).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/practice$/);
  await expect(practiceTab).toHaveAttribute("aria-current", "page");
  await expect(checkTab).not.toHaveAttribute("aria-current", "page");
  await page.reload();
  await expect(page.getByText("Scenario 1 of 3")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(checkTab).toHaveAttribute("aria-current", "page");
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "Practice", exact: true })).toBeVisible();
});

test("practice gives reviewed feedback and progresses without calling analysis", async ({ page }) => {
  const analysisRequests: string[] = [];
  await page.route("**/api/analyze", async (route) => {
    analysisRequests.push(route.request().method());
    await route.abort();
  });
  await page.goto("/practice");
  const question = page.getByRole("heading", { name: "What would you do next?" });
  const feedback = page.getByRole("status");
  const next = page.getByRole("button", { name: "Next scenario" });
  const progress = (index: number) => page.getByText(`Scenario ${index} of 3`, { exact: true });
  await expect(progress(1)).toBeVisible();
  await expect(next).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Reply with the six-digit code." })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(feedback).toHaveAttribute("aria-live", "polite");
  await expect(feedback).toContainText("There’s a safer option.");
  await expect(feedback).toContainText("A reply would give the sender a private code");
  await expect(feedback).toContainText("Open my usual banking app and check KYC there.");
  await expect(feedback.locator("blockquote")).toHaveText("reply with the six-digit code we just sent");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.keyboard.press("Tab");
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(progress(2)).toBeVisible();
  await expect(question).toBeFocused();
  await expect(feedback).toBeEmpty();
  await page.keyboard.press("Tab");
  const support = page.getByRole("button", { name: "Open my usual banking app and find support there." });
  await expect(support).toBeFocused();
  await page.keyboard.press("Space");
  await expect(feedback).toContainText("You chose the safest action.");
  await expect(feedback.locator("blockquote")).toHaveText("Call [example number] now to update your KYC");
  await next.click();

  await expect(progress(3)).toBeVisible();
  const finish = async () => {
    await page.getByRole("button", { name: "Review my KYC status next time I open my usual banking app." }).click();
    await expect(feedback).toContainText("sender’s identity remains unverified");
    await expect(page.getByRole("button", { name: "Practice again" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Check a message" }).last()).toBeVisible();
    await expect(page).toHaveURL(/\/practice$/);
  };
  await finish();
  await page.getByRole("button", { name: "Practice again" }).click();
  await expect(progress(1)).toBeVisible();
  await expect(question).toBeFocused();
  await expect(feedback).toBeEmpty();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);

  await page.getByRole("button", { name: "Open my usual banking app and check KYC there." }).click();
  await next.click();
  await support.click();
  await next.click();
  await finish();
  await page.getByRole("link", { name: "Check a message" }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("textbox", { name: "Your message" })).toBeEmpty();
  expect(analysisRequests).toEqual([]);
});
