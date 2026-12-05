import { chromium } from "@playwright/test";

const suppliedUrl = process.argv[2];
if (!suppliedUrl) {
  console.error("Usage: node scripts/check-production-ui.mjs <authorized-production-url>");
  process.exit(1);
}
const url = new URL(suppliedUrl);
if (url.protocol !== "https:" || url.username || url.password) {
  throw new Error("Pass the HTTPS production URL without credentials.");
}

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const page = await browser.newPage({ viewport: { width: 320, height: 720 } });
const message = "To reopen the profile review, text us the one-time code from the bank’s last message.";
let posts = 0;
page.on("request", (request) => {
  if (request.method() === "POST" && new URL(request.url()).pathname === "/api/analyze") posts++;
});
try {
  const home = await page.goto(url.origin, { waitUntil: "domcontentloaded", timeout: 20000 });
  await page.getByLabel("Your message").fill(message);
  const start = performance.now();
  const pending = page.waitForResponse((response) =>
    response.request().method() === "POST" && new URL(response.url()).pathname === "/api/analyze", { timeout: 15000 });
  await page.getByRole("button", { name: "Check message" }).click();
  const response = await pending;
  const result = await response.json().catch(() => null);
  const latencyMs = Math.round(performance.now() - start);
  const exactEvidence = typeof result?.evidence === "string" && result.evidence.length > 0 && message.includes(result.evidence);
  const correctAdvice = result?.action === "Keep the code private. Open your banking app yourself to check your KYC status.";
  let visible = false;
  if (response.ok() && exactEvidence && correctAdvice) {
    await page.getByRole("heading", { name: result.action, exact: true }).waitFor({ timeout: 4000 });
    const evidence = page.locator("blockquote");
    await evidence.waitFor({ timeout: 4000 });
    visible = (await evidence.textContent()) === result.evidence;
  }
  const pass = home?.status() === 200 && response.status() === 200 && posts === 1
    && result?.finding === "request_to_share_secret" && exactEvidence && correctAdvice && visible;
  console.log(JSON.stringify({
    utc: new Date().toISOString(), url: url.origin, browser: browser.version(),
    homeHttp: home?.status(), analysisHttp: response.status(), posts, latencyMs, pass,
    finding: result?.finding, exactEvidence, correctAdvice, visible,
  }));
  if (!pass) process.exitCode = 1;
} catch {
  console.log(JSON.stringify({ utc: new Date().toISOString(), url: url.origin, posts, pass: false, reason: "UI check did not complete" }));
  process.exitCode = 1;
} finally {
  await browser.close();
}
