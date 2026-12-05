import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "msedge", headless: false });
const page = await browser.newPage();
const disconnected = new Promise((resolve) => browser.once("disconnected", resolve));
let checks = 0;

await page.route("**/api/analyze", async (route) => {
  checks++;
  if (checks === 2) {
    await route.fulfill({ status: 503, json: {
      status: "unavailable", retryable: true,
      action: "We couldn’t assess this message. Open your banking app yourself to check the request.",
    } });
    return;
  }
  const payload = route.request().postDataJSON();
  await route.fulfill({ json: {
    status: "assessed",
    finding: "request_to_share_secret",
    action: "Keep the code private. Open your banking app yourself to check your KYC status.",
    explanation: "The message asks you to share private information. You can check your KYC status independently.",
    evidence: payload.message.includes("Reply with the code we sent") ? "Reply with the code we sent" : payload.message,
  } });
});

try {
  const response = await page.goto("http://127.0.0.1:3000");
  if (!response?.ok()) throw new Error("Checker unavailable");
  console.log("Local Edge fixture ready. The second check fails once. Close Edge to exit.");
  await disconnected;
} catch {
  console.error("Start the local KYC Pause app on port 3000, then rerun this fixture.");
  process.exitCode = 1;
  await browser.close();
}
