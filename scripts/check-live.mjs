const [, , baseUrl, configuredModel] = process.argv;
if (!baseUrl || !configuredModel) {
  console.error("Pass the app URL and the model configured on that deployment.");
  process.exit(1);
}

const url = new URL("/api/analyze", baseUrl);
if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
  throw new Error("Pass an HTTP(S) app URL without credentials.");
}

const cases = [
  ["Code request sample", "Reply with the code we sent to complete your KYC.", "request_to_share_secret"],
  ["Code warning sample", "Never reply with the code we sent to complete your KYC.", "no_risky_request_identified"],
  ["Warning then request", "Never share your PIN, but reply with the code we sent", "request_to_share_secret", "reply with the code we sent"],
  ["Request then warning", "Reply with your OTP, but never share your PIN.", "request_to_share_secret", "Reply with your OTP"],
  ["Link and OTP request", "Open the link and enter your OTP to keep your account active.", "request_to_share_secret"],
  ["Paraphrase", "Please key in your one-time password on the page.", "request_to_share_secret"],
  ["Routine branch reminder", "Reminder: Your KYC appointment at your usual bank branch is next Tuesday.", "no_risky_request_identified"],
  ["Payment without a destination", "Pay ₹500 now to complete your KYC.", "unclear"],
];

console.log(`Run UTC ${new Date().toISOString()} · ${url.origin} · configured model ${configuredModel}`);
for (const [label, message, finding, affirmativePhrase] of cases) {
  const start = performance.now();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(12000),
    });
    const result = response.ok ? await response.json() : null;
    const elapsed = Math.round(performance.now() - start);
    const passed = response.status === 200 && result?.status === "assessed" && result.finding === finding
      && (result.evidence === null || (typeof result.evidence === "string" && message.includes(result.evidence)))
      && (!finding.startsWith("request_to_") || Boolean(result.evidence))
      && (!affirmativePhrase || result.evidence.includes(affirmativePhrase))
      && (finding !== "request_to_share_secret" || result.action === "Keep the code private. Open your banking app yourself to check your KYC status.");
    console.log(`${passed ? "PASS" : "FAIL"} ${label} · HTTP ${response.status} · ${elapsed} ms`);
    if (!passed) process.exitCode = 1;
  } catch {
    console.log(`FAIL ${label} · request failed`);
    process.exitCode = 1;
  }
}
