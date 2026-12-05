# KYC Pause

KYC Pause helps someone who gets a bank or KYC message on SMS or WhatsApp decide what to do before sharing information or money. Paste the message or pick an example, run the check, read one immediate action, inspect the quoted wording, and clear the draft. An ordinary reminder still leaves the sender’s identity unverified.

**Check a message** is the default page. The **Practice** tab offers three fictional messages with reviewed feedback about mixed instructions, supplied contacts, and routine reminders. Practice runs in page memory and uses no Gemini or analysis requests. Its scenarios are separate from the live evaluation set.

## Run locally

Use Node.js 24 and npm, matching CI and Vercel. On Windows PowerShell, use `npm.cmd` if script execution blocks `npm.ps1`.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. For live analysis, copy `.env.example` to `.env.local`, set the server-only `GEMINI_API_KEY` from your Google AI Studio project, and restart Next.js. Set `GEMINI_MODEL` to override the default, `gemini-3.5-flash-lite`. Google lists standard input and output for this model on the free tier, subject to project access and quota. Without a key, the app returns the retryable unavailable result. [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite)

```sh
npm test
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
```

Run the browser suite against the build from PowerShell with `$env:APP_TEST_PRODUCTION='1'; npm.cmd run test:browser`, or from a POSIX shell with `APP_TEST_PRODUCTION=1 npm run test:browser`. Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Microsoft Edge. The test server runs with an empty Gemini key. [GitHub Actions](.github/workflows/checks.yml) runs lint, type checking, unit tests, and the production build on pushes and pull requests with no Gemini credentials.

### Optional live evaluation

Run only against an authorized app, with permission to spend its API quota. All [14 invented evaluation messages](scripts/evaluation-cases.mjs) have an expected finding and a rationale. Use `--case direct-otp` for exactly one request, or omit it for the whole set. The default gap between requests is seven seconds. Increase `--pace-ms` for tighter limits.

```sh
node scripts/check-live.mjs <app-url> gemini-3.5-flash-lite --pace-ms 7000
```

The report records the UTC timestamp, configured model if supplied, sample size, expected and observed findings, and outcome counts. It separates assessed latency from failed and throttled latency, and exits nonzero for any failed case. It prints case IDs and timings without message bodies or Gemini output.

## Architecture and privacy

The browser validates and masks text before calling `POST /api/analyze`. The endpoint streams at most 8 KiB before parsing, validates exactly one string of at most 2,000 Unicode code points, and masks it again. It sends the masked text to Gemini in one server-side request with an eight-second deadline. Gemini returns a finding and evidence. The server validates the output and selects reviewed action and explanation text.

The API returns `200` with an assessed result, `400` for invalid input, `413` for oversized input, and `503` when analysis is unavailable. The browser handles Vercel’s `429` even with a non-JSON response, uses `Retry-After` when valid, and distinguishes a reported offline state from an undiagnosed connection failure. Failures preserve the draft and offer manual retry and independent verification. Application responses use `Cache-Control: no-store`.

Drafts live in page memory until the user clears or reloads the page. **Preview what gets sent** shows the exact masked text the browser sends on Check. Opening the preview works locally. Masking covers common identifying numbers, likely secrets, and common URL forms. It can miss names, unusual identifiers, and obfuscated URLs. Remove those details before checking. Gemini receives the masked text. The app stores no history and emits no message bodies or model responses to its logs or analytics. The checker evaluates wording and cannot verify the sender’s identity.

Use invented messages for the free-tier demo. Under Google’s Unpaid Services terms, Google may use inputs and outputs to improve its services, and human reviewers may process them. Keep sensitive, confidential, and personal information out of free-tier requests. Google requires Paid Services for API clients made available to users in the EEA, Switzerland, or the UK. Verify eligibility for the intended demo audience before enabling inference. [Gemini API terms](https://ai.google.dev/gemini-api/terms)

## Vercel release

1. With owner authorization, push the verified commits to the [KYC Pause GitHub repository](https://github.com/Abhay-Kamath-P/kyc-pause) and import that repository in Vercel as a Next.js project. Select Node.js 24, keep Vercel system environment variables exposed, and deploy with `KYC_WAF_VERIFIED` unset. The endpoint returns `503` while inference is disabled.
2. In **Firewall → Configure**, publish a custom rule matching method `POST` and path exactly `/api/analyze`. Use a fixed 60-second window keyed by IP with the default `429` block action. Start with a controlled limit of 2 requests and test three consecutive requests from one signed-out client using a short invented message. Verify that accepted requests reach the unavailable endpoint and the excess request returns `429`. Check the rule in Firewall traffic and verify the intended public host and direct production deployment URL. Restore the intended limit of 10 per minute and verify the published rule. [Vercel Firewall rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
3. In **Production** only, set the server-only `GEMINI_API_KEY` for the eligible free-tier demo project, optionally set `GEMINI_MODEL`, and set `KYC_WAF_VERIFIED=true` after verifying the rule. Redeploy. On Vercel, inference requires `VERCEL_ENV=production` and the firewall flag. If the rule is removed, disable the flag and redeploy before admitting public traffic.
4. In the Vercel project’s **Overview**, confirm the active deployment is **Production** and shows the intended Git commit. Give judges the production domain listed in **Settings → Domains** that routes to this deployment. Signed-out verification of the current release and a live suite run both remain pending. Run them only with the owner’s authorization and quota budget. [Vercel deployments](https://vercel.com/docs/deployments) · [Vercel domains](https://vercel.com/docs/domains/working-with-domains)
5. Confirm that judges can open the public repository and production URL, approve and publish the LinkedIn draft, and submit all three links on Hack2Skill.

## Judging evidence

- **Local and mocked, 2026-12-05:** Lint, type checking, the production build, 55 unit tests, and seven Edge browser tests passed. The browser suite used mocked assessments and the real local unavailable route with Gemini disabled. At 320 px, axe found zero violations in the checked checker result, connection error, and Practice question and feedback states. Practice sent zero analysis requests. A loopback stub previously verified the evaluator’s reporting, failure exit status, and single-case mode.
- **Historical production, 2026-12-05:** One invented OTP case passed with HTTP `200` in 4,959 ms. The production model setting was not independently verified. This release review was local-only at the owner’s request. Current signed-out access, Firewall enforcement, and live-model results remain pending.
- **Manual accessibility:** Windows Narrator speech has not been verified. In Edge, turn on Narrator, tab to the message field, enter an invented message, submit, and listen for the immediate action. Move to the evidence and expand the independent-verification guidance with Enter. Clear the draft. Repeat with the browser offline, listen for the recovery instructions, reconnect, and use **Try again**. Use mocked results or a local fixture for this walkthrough to avoid provider usage.

| Criterion | Evidence |
| --- | --- |
| Code Quality | [Shared contract](lib/contract.ts), [Gemini adapter](lib/gemini.ts), and [CI workflow](.github/workflows/checks.yml) cover typed boundaries and reproducible build checks. |
| Security | [Unit tests](tests/analysis.test.ts) cover malformed input, masking at the provider boundary, untrusted instructions, and quoted evidence. [Browser tests](tests/browser/checker.spec.ts) exercise inert rendering. [.env.example](.env.example) contains placeholders. |
| Efficiency | [Streamed body cap](lib/http.ts), [deadline and one call](lib/analysis.ts), and [browser request assertions](tests/browser/checker.spec.ts) cover duplicate checks and confirm editing and opening guidance require no analysis calls. |
| Testing | [Provider stubs](tests/analysis.test.ts) cover masking and intent. [Recovery tests](tests/recovery.test.ts) cover throttling and connectivity. The [evaluation runner](scripts/check-live.mjs) reports outcomes for 14 invented cases. |
| Accessibility | [Edge automation](tests/browser/checker.spec.ts) covers the 320-pixel viewport, keyboard focus and disclosures, status and alert regions, and axe checks. The manual screen-reader walkthrough is pending above. |
| Problem Statement Alignment | [The checker](app/checker.tsx) shows the immediate action and exact evidence. [Reviewed guidance](lib/verification.ts) explains how to verify through the banking app. Both samples and pasted messages use the same endpoint. |

## 60-second demo

- **0–10 seconds:** Explain that a bank-looking message can create urgency before anyone verifies it.
- **10–30 seconds:** Select **Asks for the code**, check it, and show the action and the quoted request.
- **30–45 seconds:** Select **Warns against sharing the code**. Show how “Never” changes the finding and why the sender’s identity is still unverified.
- **45–60 seconds:** Open **How do I check this myself?**, show the steps for verifying through the banking app, then clear the draft.
- **Optional:** Open **Practice**, choose an answer for the mixed-instruction scenario, and show the feedback and exact wording.

## LinkedIn draft

I built **KYC Pause** for PromptWars Bengaluru. It helps people who receive a bank or KYC message on SMS or WhatsApp pause before sharing information or money. Paste the message to get one immediate action and see the wording behind it. Try the two code-sharing examples to see how one word changes the advice.

- Demo: [add verified Vercel URL]
- Source: https://github.com/Abhay-Kamath-P/kyc-pause
