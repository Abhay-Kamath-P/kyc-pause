const baseUrl = process.argv[2];
if (!baseUrl) {
  console.error("Pass the local or deployed app URL, for example http://localhost:3000.");
  process.exit(1);
}

const url = new URL("/api/analyze", baseUrl);
if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
  throw new Error("Pass an HTTP(S) app URL without credentials.");
}

const cases = [
  ["Code request", "Reply with the code we sent", "request_to_share_secret"],
  ["Negated code request", "Never reply with the code we sent", "no_risky_request_identified"],
  ["Mixed request", "Open the link and enter your OTP to keep your account active.", "request_to_share_secret"],
  ["Paraphrase", "Please key in your one-time password on the page.", "request_to_share_secret"],
  ["Routine reminder", "Your KYC review is due next month. Check in the banking app you usually use.", "no_risky_request_identified"],
  ["Payment without a destination", "Pay ₹500 now to complete your KYC.", "unclear"],
];

for (const [label, message, finding] of cases) {
  const start = performance.now();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(12000),
    });
    const elapsed = Math.round(performance.now() - start);
    const result = response.ok ? await response.json() : null;
    const passed = response.status === 200 && result?.status === "assessed" && result.finding === finding
      && (result.evidence === null || (typeof result.evidence === "string" && message.includes(result.evidence)))
      && (!finding.startsWith("request_to_") || Boolean(result.evidence))
      && (finding !== "request_to_share_secret" || result.action === "Keep the code private. Open your banking app yourself to check your KYC status.");
    console.log(`${passed ? "PASS" : "FAIL"} ${label} · HTTP ${response.status} · ${elapsed} ms`);
    if (!passed) process.exitCode = 1;
  } catch {
    console.log(`FAIL ${label} · request failed`);
    process.exitCode = 1;
  }
}
