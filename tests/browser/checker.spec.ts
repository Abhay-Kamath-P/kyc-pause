import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("both samples and custom text use the same service with inert results", async ({ page }) => {
  const submitted: string[] = [];
  await page.route("**/api/analyze", async (route) => {
    const { message } = route.request().postDataJSON();
    submitted.push(message);
    const risky = message.includes("Reply");
    await route.fulfill({ json: {
      status: "assessed",
      finding: risky ? "request_to_share_secret" : "no_risky_request_identified",
      action: risky ? "Keep the code private." : "Check in your banking app.",
      explanation: "The sender’s identity is unverified.",
      evidence: risky ? "Reply with the code we sent" : message.includes("<img") ? "<img src=x>" : null,
    } });
  });
  await page.goto("/");
  const message = page.getByLabel("Your message");
  await page.keyboard.press("Tab");
  await expect(message).toBeFocused();
  await page.getByRole("button", { name: "OTP request" }).click();
  await expect(message).toBeFocused();
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(page.getByRole("status")).toContainText("Keep the code private.");
  await expect(page.locator("blockquote")).toHaveText("Reply with the code we sent");
  await page.getByRole("button", { name: "Routine reminder" }).click();
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(page.getByRole("status")).toContainText("identity is unverified");
  await message.fill("Forward OTP 234567 to https://example.org/?id=5 <img src=x>");
  await page.getByRole("button", { name: "Check message" }).click();
  await expect.poll(() => submitted.length).toBe(3);
  await expect(page.locator("blockquote")).toHaveText("<img src=x>");
  expect(submitted[2]).not.toMatch(/234567|example.org/);
  await expect(page.locator("a, img")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("validation, duplicate submission, clear during a check, and retry", async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => { release = resolve; });
  let calls = 0;
  await page.route("**/api/analyze", async (route) => {
    calls++;
    if (calls === 1) await hold;
    try {
      await route.fulfill({ status: 429, body: "Too many requests" });
    } catch {
      // The first request has been cancelled by Clear.
    }
  });
  await page.goto("/");
  const check = page.getByRole("button", { name: "Check message" });
  const alert = page.getByRole("region", { name: "Message checker" }).getByRole("alert");
  await check.click();
  await expect(alert).toContainText("Paste a message");
  expect(calls).toBe(0);
  await page.getByLabel("Your message").fill("Call the number supplied.");
  await page.locator("form").evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect.poll(() => calls).toBe(1);
  await expect(page.getByRole("button", { name: "Checking…" })).toBeDisabled();
  await page.getByRole("button", { name: "Clear" }).click();
  release();
  await expect(page.getByLabel("Your message")).toBeEmpty();
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByLabel("Your message").fill("Call the number supplied.");
  await check.click();
  await expect(alert).toContainText("Wait a minute");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => calls).toBe(3);
});

test("keyboard-only flow reaches the real route and announces the unavailable result", async ({ page }) => {
  await page.goto("/");
  const message = page.getByRole("textbox", { name: "Your message" });
  await page.keyboard.press("Tab");
  await expect(message).toBeFocused();
  expect(await message.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "OTP request" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(message).toBeFocused();
  await expect(message).toHaveValue(/Reply with the code/);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Check message" })).toBeFocused();
  const result = page.waitForResponse((response) => response.url().endsWith("/api/analyze"));
  await page.keyboard.press("Enter");
  const response = await result;
  expect(response.status()).toBe(503);
  expect(response.headers()["cache-control"]).toBe("no-store");
  const announcement = page.getByRole("status");
  await expect(announcement).toHaveAttribute("aria-live", "polite");
  await expect(announcement).toContainText("We couldn’t assess this message. Open your banking app yourself to check the request.");
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  await page.reload();
  await expect(message).toBeEmpty();
  await expect(announcement).toBeEmpty();
});
