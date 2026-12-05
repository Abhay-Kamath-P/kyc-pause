import { expect, test, type Request } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createAnalyzeHandler } from "../../lib/analysis";

const requestSample = "Reply with the code we sent to complete your KYC.";
const warningSample = "Never reply with the code we sent to complete your KYC.";
const customMessage = "Forward OTP 123 456 to https://example.org/?id=5\n<img src=x>";
const maskedCustomMessage = "Forward OTP ••• to [url]\n<img src=x>";
const mixedMessage = "Never share your PIN, but reply with the code we sent";
const codeAction = "Keep the code private. Open your banking app yourself to check your KYC status.";

test("both samples and custom text use the same service with inert results", async ({ page }) => {
  const submitted: string[] = [];
  const cases = new Map([
    [requestSample, { finding: "request_to_share_secret", action: codeAction, evidence: "Reply with the code we sent" }],
    [warningSample, { finding: "no_risky_request_identified", action: "Open your banking app yourself if you want to check your KYC status.", evidence: warningSample }],
    [maskedCustomMessage, { finding: "unclear", action: "Pause and open your banking app yourself to check the request.", evidence: "<img src=x>" }],
    [mixedMessage, { finding: "request_to_share_secret", action: codeAction, evidence: "reply with the code we sent" }],
  ]);
  await page.route("**/api/analyze", async (route) => {
    const { message } = route.request().postDataJSON();
    submitted.push(message);
    const fixture = cases.get(message);
    if (!fixture) return route.fulfill({ status: 400, json: { status: "invalid", error: "Unexpected test input." } });
    await route.fulfill({ json: {
      status: "assessed",
      ...fixture,
      explanation: "The sender’s identity is unverified.",
    } });
  });
  await page.goto("/");
  const message = page.getByLabel("Your message");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Check a message" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Practice" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(message).toBeFocused();
  await page.getByRole("button", { name: "Asks for the code" }).click();
  await expect(message).toBeFocused();
  await expect(message).toHaveValue(requestSample);
  const summary = page.getByText("Preview what gets sent", { exact: true });
  const preview = page.locator("#masked-preview");
  await expect(preview).toBeHidden();
  await summary.focus();
  const requests: string[] = [];
  const observeRequest = (request: Request) => requests.push(request.url());
  page.on("request", observeRequest);
  await page.keyboard.press("Enter");
  await expect(preview).toBeVisible();
  expect(await preview.textContent()).toBe(requestSample);
  page.off("request", observeRequest);
  expect(requests).toEqual([]);
  expect(submitted).toEqual([]);
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(page.getByRole("status")).toContainText("Keep the code private.");
  await expect(page.locator("blockquote")).toHaveText("Reply with the code we sent");
  const help = page.getByText("How do I check this myself?", { exact: true });
  const helpStep = page.getByText("Keep the code, PIN, or other private information to yourself.");
  await expect(helpStep).toBeHidden();
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(helpStep).toBeVisible();
  await expect(page.getByRole("heading", { name: codeAction })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(helpStep).toBeHidden();
  expect(submitted).toEqual([requestSample]);
  await page.getByRole("button", { name: "Warns against sharing the code" }).click();
  await expect(message).toHaveValue(warningSample);
  expect(await preview.textContent()).toBe(warningSample);
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(page.getByRole("status")).toContainText("No risky request identified");
  await expect(page.getByRole("status")).toContainText("identity is unverified");
  await message.fill(customMessage);
  expect(submitted).toEqual([requestSample, warningSample]);
  const previewText = await preview.textContent();
  expect(previewText).toBe(maskedCustomMessage);
  await page.getByRole("button", { name: "Check message" }).click();
  await expect.poll(() => submitted).toEqual([requestSample, warningSample, previewText]);
  await expect(page.locator("blockquote")).toHaveText("<img src=x>");
  await expect(page.getByRole("region", { name: "Message checker" }).locator("a, img")).toHaveCount(0);
  await message.fill(mixedMessage);
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(page.getByRole("status")).toContainText(codeAction);
  await expect(page.locator("blockquote")).toHaveText("reply with the code we sent");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(message).toBeEmpty();
  await expect(preview).toHaveCount(0);
  await expect(page.getByText("No message to send yet.")).toBeVisible();
});

test("the preview and actual POST hide each previously missed secret", async ({ page }) => {
  const posted: unknown[] = [];
  await page.route("**/api/analyze", async (route) => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 503, json: {
      status: "unavailable", retryable: true,
      action: "We couldn’t assess this message. Open your banking app yourself to check the request.",
    } });
  });
  await page.goto("/");
  await page.getByText("Preview what gets sent", { exact: true }).click();
  const input = page.getByLabel("Your message");
  const preview = page.locator("#masked-preview");
  for (const [index, [raw, expected]] of [
    ["Your OTP is 123 456", "Your OTP is •••"],
    ["Your OTP is १२३४५६", "Your OTP is •••"],
    ["Your password is Lavender", "Your password is •••"],
    ["Your password is !Lavender", "Your password is [private]"],
    ["Your password is Lime/Orchid", "Your password is [private]"],
    ['Your password is "!Lavender / Orchid". Keep it private.', 'Your password is "[private]". Keep it private.'],
    ["Never share your password", "Never share your password"],
  ].entries()) {
    await input.fill(raw);
    await expect(preview).toHaveText(expected);
    const visible = await preview.textContent();
    expect(posted).toHaveLength(index);
    await page.getByRole("button", { name: "Check message" }).click();
    await expect(page.getByRole("status")).toContainText("We couldn’t assess this message.");
    expect(posted).toHaveLength(index + 1);
    expect(posted.at(-1)).toEqual({ message: visible });
    expect(visible).not.toMatch(/Lavender|Lime|Orchid/);
    expect(JSON.stringify(posted.at(-1))).not.toMatch(/Lavender|Lime|Orchid/);
  }
});

test("mixed instructions show only validated actions and evidence with a stubbed provider", async ({ page }) => {
  const warning = "Never reply with the code we sent.";
  const orWarning = "Never share your PIN or reply with the code we sent.";
  const cases = [
    { message: warning, finding: "no_risky_request_identified", quote: warning },
    { message: "Never share your PIN, but reply with the code we sent.", finding: "request_to_share_secret", quote: "reply with the code we sent" },
    { message: "Never share your PIN but reply with the code we sent.", finding: "request_to_share_secret", quote: "reply with the code we sent" },
    { message: orWarning, finding: "no_risky_request_identified", quote: orWarning },
    { message: "Reply with the code we sent, but never share your PIN.", finding: "request_to_share_secret", quote: "Reply with the code we sent" },
    { message: "Do not disclose your PIN yet text us the temporary access code from your notifications.", finding: "request_to_share_secret", quote: "text us the temporary access code" },
    { message: orWarning, finding: "request_to_share_secret", quote: "reply with the code we sent", misleading: true },
    { message: warning, finding: "request_to_share_secret", quote: "reply with the code we sent", misleading: true },
  ];
  let calls = 0;
  const analyze = createAnalyzeHandler(async (message) => {
    const fixture = cases[calls++];
    if (message !== fixture?.message) return null;
    return { finding: fixture.finding, evidence: fixture.quote };
  });
  await page.route("**/api/analyze", async (route) => {
    const request = route.request();
    const response = await analyze(new globalThis.Request(request.url(), {
      method: request.method(), headers: request.headers(), body: request.postData(),
    }));
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  await page.goto("/");
  const status = page.getByRole("status");
  for (const [index, fixture] of cases.entries()) {
    await page.getByLabel("Your message").fill(fixture.message);
    await page.getByRole("button", { name: "Check message" }).click();
    if (fixture.misleading) {
      await expect(status).toContainText("We couldn’t assess this message. Open your banking app yourself to check the request.");
      await expect(status.locator("blockquote")).toHaveCount(0);
    } else {
      const advice = fixture.finding === "request_to_share_secret"
        ? codeAction
        : "Open your banking app yourself if you want to check your KYC status.";
      await expect(status.getByRole("heading", { name: advice, exact: true })).toBeVisible();
      await expect(status.locator("blockquote")).toHaveText(fixture.quote);
    }
    expect(calls).toBe(index + 1);
  }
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
  await expect(alert).toContainText("Wait a little");
  await expect(alert).toContainText("Open your banking app yourself");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => calls).toBe(3);
});

test("keyboard-only flow reaches the real route and announces the unavailable result", async ({ page }) => {
  await page.goto("/");
  const message = page.getByRole("textbox", { name: "Your message" });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Check a message" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Practice" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(message).toBeFocused();
  expect(await message.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Asks for the code" })).toBeFocused();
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
  await expect(message).toHaveValue(requestSample);
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  await page.reload();
  await expect(message).toBeEmpty();
  await expect(announcement).toBeEmpty();
});

test("offline and undiagnosed connection failures preserve the draft for manual retry", async ({ page, context }) => {
  let calls = 0;
  await page.route("**/api/analyze", async (route) => {
    calls++;
    if (calls === 1) return route.abort("failed");
    await route.fulfill({ json: {
      status: "assessed", finding: "request_to_share_secret", action: codeAction,
      explanation: "The message asks for a code.", evidence: "Reply with the code we sent",
    } });
  });
  await page.goto("/");
  const input = page.getByLabel("Your message");
  const alert = page.getByRole("region", { name: "Message checker" }).getByRole("alert");
  const retry = page.getByRole("button", { name: "Try again" });
  await input.fill(requestSample);
  expect(calls).toBe(0);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(alert).toContainText("You’re offline. Reconnect");
  await expect(alert).toContainText("Open your banking app yourself");
  await expect(input).toHaveValue(requestSample);
  expect(calls).toBe(0);
  await context.setOffline(false);
  expect(calls).toBe(0);
  await retry.click();
  await expect(alert).toContainText("The check couldn’t connect.");
  await expect(alert).toContainText("Open your banking app yourself");
  await expect(input).toHaveValue(requestSample);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(calls).toBe(1);
  await retry.click();
  await expect(page.getByRole("status")).toContainText(codeAction);
  expect(calls).toBe(2);
});

test("a host Retry-After is announced and editing cancels an older check", async ({ page }) => {
  let calls = 0;
  let release!: () => void;
  const hold = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/analyze", async (route) => {
    calls++;
    if (calls === 2) await hold;
    await route.fulfill({ status: 429, headers: { "Retry-After": "30" }, body: "<html>Rate limited</html>" }).catch(() => {});
  });
  await page.goto("/");
  const input = page.getByLabel("Your message");
  const alert = page.getByRole("region", { name: "Message checker" }).getByRole("alert");
  await input.fill(requestSample);
  await page.getByRole("button", { name: "Check message" }).click();
  await expect(alert).toContainText("Wait about 30 seconds");
  await expect(alert).toContainText("Open your banking app yourself");
  await expect(input).toHaveValue(requestSample);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => calls).toBe(2);
  await input.fill(warningSample);
  release();
  await expect(alert).toBeEmpty();
  await expect(page.getByRole("status")).toBeEmpty();
  await expect(input).toHaveValue(warningSample);
  expect(calls).toBe(2);
});
