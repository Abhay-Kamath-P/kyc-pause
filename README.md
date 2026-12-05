# KYC Pause

[Try the demo](https://kyc-pause.vercel.app)

**Fraud Shield: Fighting AI-Powered Scams** · **Approach stage**

A bank impersonator sends a KYC message over SMS or WhatsApp and threatens to block the recipient’s account. KYC Pause helps someone under that pressure decide what to do before sharing a code, using a contact supplied in the message, or sending money.

KYC Pause masks likely sensitive values and asks Gemini what action the sender requests. It checks that quoted evidence appears verbatim in the masked message and supports the finding, then selects reviewed guidance. If the wording is unclear or analysis is unavailable, it advises opening your usual banking app independently to check the request.

**Assumptions and limits.** The checker accepts pasted English text. The sender’s identity remains unverified, and masking can miss personal details. Remove those details before submitting. **Practice** uses three fictional scenarios with reviewed feedback and makes zero AI requests.

## Try it in 30 seconds

1. Select **Asks for the code**, then **Check message**. The sample says “Reply with the code we sent to complete your KYC.”
2. Select **Warns against sharing the code**, then **Check message**. The sample says “Never reply with the code we sent to complete your KYC.”
3. Compare the immediate advice and the wording shown as evidence. The first message asks for a private code. The second warns you to keep it private, and the sender’s identity remains unverified.

[See the recorded 13/15 production evaluation](#production-evaluation-2026-12-05-at-0806-utc)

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

Run only against an authorized app, with permission to spend its API quota. All [15 invented evaluation messages](scripts/evaluation-cases.mjs) have an expected finding and a rationale. Use `--case direct-otp` for exactly one request, or omit it for the whole set. The default gap between requests is seven seconds. Increase `--pace-ms` for tighter limits.

```sh
node scripts/check-production-ui.mjs <authorized-production-url>
node scripts/check-live.mjs <authorized-production-url> --set original --pace-ms 7000
node scripts/check-live.mjs <authorized-production-url> --set pairs --pace-ms 7000
node scripts/check-live.mjs <authorized-production-url> --set held-out --pace-ms 7000
```

The UI check opens a fresh browser context and submits one invented message through the checker. Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Edge. Allow at least seven seconds before starting the API evaluation. The API report records the UTC timestamp, configured model if supplied, sample size, expected and observed findings, evidence and advice checks, and outcome counts. It separates assessed latency from failed and throttled latency, and exits nonzero for any failed case. Both scripts report outcomes and timings without printing message bodies or model output.

The original set retains all 15 cases and their original labels. The [follow-up sets](scripts/follow-up-cases.mjs) contain the two punctuation-free contrast cases and six separately labeled held-out messages. Add `--revision <verified-revision>` only after confirming which build the URL serves. Keep at least seven seconds between sets.

## Architecture and privacy

The browser validates and masks text before calling `POST /api/analyze`. The endpoint streams at most 8 KiB before parsing, validates exactly one string of at most 2,000 Unicode code points, and masks it again. It sends the masked text to Gemini in one server-side request with an eight-second deadline. Gemini returns a finding and evidence. The server validates the output and selects reviewed action and explanation text.

The API returns `200` with an assessed result, `400` for invalid input, `413` for oversized input, and `503` when analysis is unavailable. The browser handles Vercel’s `429` even with a non-JSON response, uses `Retry-After` when valid, and distinguishes a reported offline state from an undiagnosed connection failure. Failures preserve the draft and offer manual retry and independent verification. Application responses use `Cache-Control: no-store`.

The server can log `kyc_analysis_unavailable` with one fixed category: `provider_timeout`, `provider_quota`, `upstream_failure` (including configuration or transport failures), `malformed_model_output`, or `rejected_evidence`. The public response still gives independent verification advice. The diagnostic excludes message text, evidence, prompts, keys, provider responses, and exceptions.

Drafts live in page memory until the user clears or reloads the page. **Preview what gets sent** shows the exact masked text the browser sends on Check. Opening the preview works locally. Masking covers common identifying numbers, likely secrets, and common URL forms. It can miss names, unusual identifiers, and obfuscated URLs. Remove those details before checking. Gemini receives the masked text. The app stores no history and emits no message bodies or model responses to its logs or analytics. The checker evaluates wording and cannot verify the sender’s identity.

Use invented messages for the free-tier demo. Under Google’s Unpaid Services terms, Google may use inputs and outputs to improve its services, and human reviewers may process them. Keep sensitive, confidential, and personal information out of free-tier requests. Google requires Paid Services for API clients made available to users in the EEA, Switzerland, or the UK. Verify eligibility for the intended demo audience before enabling inference. [Gemini API terms](https://ai.google.dev/gemini-api/terms)

## Vercel release

1. With owner authorization, push the verified commits to the [KYC Pause GitHub repository](https://github.com/Abhay-Kamath-P/kyc-pause) and import that repository in Vercel as a Next.js project. Select Node.js 24, keep Vercel system environment variables exposed, and deploy with `KYC_WAF_VERIFIED` unset. The endpoint returns `503` while inference is disabled.
2. In **Firewall → Configure**, publish a custom rule matching method `POST` and path exactly `/api/analyze`. Use a fixed 60-second window keyed by IP with the default `429` block action. Start with a controlled limit of 2 requests and test three consecutive requests from one signed-out client using a short invented message. Verify that accepted requests reach the unavailable endpoint and the excess request returns `429`. Check the rule in Firewall traffic and verify the intended public host and direct production deployment URL. Restore the intended limit of 10 per minute and verify the published rule. [Vercel Firewall rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
3. In **Production** only, set the server-only `GEMINI_API_KEY` for the eligible free-tier demo project, optionally set `GEMINI_MODEL`, and set `KYC_WAF_VERIFIED=true` after verifying the rule. Redeploy. On Vercel, inference requires `VERCEL_ENV=production` and the firewall flag. If the rule is removed, disable the flag and redeploy before admitting public traffic.
4. In the Vercel project’s **Overview**, confirm the active deployment is **Production** and shows the intended Git commit. Give judges the production domain listed in **Settings → Domains** that routes to this deployment. Run signed-out and live checks with the owner’s authorization and quota budget. [Vercel deployments](https://vercel.com/docs/deployments) · [Vercel domains](https://vercel.com/docs/domains/working-with-domains)
5. Confirm that judges can open the public repository and production URL, approve and publish the LinkedIn draft, and submit all three links on Hack2Skill.

## Judging evidence

- **Local and mocked, 2026-12-05:** Lint, type checking, the production build, 79 unit tests, and nine Edge browser tests passed. The browser suite checked the exact preview and request body for grouped digits and passwords, including passwords with punctuation or quotes. The direct-API test also checked the outbound Gemini request with the HTTP transport mocked. Correct and misleading mixed-instruction quotes were tested through the real validator and checker UI with a stubbed provider.
- **Production, 2026-12-05:** The signed-out UI check at [kyc-pause.vercel.app](https://kyc-pause.vercel.app) passed in 1,959 ms, with one analysis request and the expected advice and exact quote visible. Separately, the API evaluation passed 13 of 15 invented cases. The public response did not expose the configured model or Git revision. Firewall settings were left in place. Enforcement at the threshold was not retested.
- **Manual accessibility:** Pending. The local Edge fixture and a checklist appear below. Automated browser tests establish focus and live-region behavior in the DOM.

| Criterion | Evidence |
| --- | --- |
| Code Quality | [Shared contract](lib/contract.ts), [Gemini adapter](lib/gemini.ts), and [CI workflow](.github/workflows/checks.yml) cover typed boundaries and reproducible build checks. |
| Security | [Unit tests](tests/analysis.test.ts) cover malformed input, masking at the provider boundary, untrusted instructions, and quoted evidence. [Browser tests](tests/browser/checker.spec.ts) exercise inert rendering. [.env.example](.env.example) contains placeholders. |
| Efficiency | [Streamed body cap](lib/http.ts), [deadline and one call](lib/analysis.ts), and [browser request assertions](tests/browser/checker.spec.ts) cover duplicate checks and confirm editing and opening guidance require no analysis calls. |
| Testing | [Provider stubs](tests/analysis.test.ts) cover masking and intent. [Recovery tests](tests/recovery.test.ts) cover throttling and connectivity. The [evaluation runner](scripts/check-live.mjs) reports outcomes for 15 invented cases. |
| Accessibility | [Edge automation](tests/browser/checker.spec.ts) covers the 320-pixel viewport, keyboard focus and disclosures, status and alert regions, and axe checks. The manual screen-reader walkthrough is pending above. |
| Problem Statement Alignment | [The checker](app/checker.tsx) shows the immediate action and exact evidence. [Reviewed guidance](lib/verification.ts) explains how to verify through the banking app. Both samples and pasted messages use the same endpoint. |

### Production evaluation, 2026-12-05 at 08:06 UTC

Reproduce with `node scripts/check-live.mjs https://kyc-pause.vercel.app --pace-ms 7000`. All nine labeled risky requests returned the expected finding, an exact quote, and the expected reviewed advice. The 14 assessed responses had a median of **1,644 ms** and a maximum of **4,498 ms**. The one unavailable response took **1,373 ms**. There were **0 missed risky requests, 0 false alarms, 1 other mismatch, 1 unavailable response, and 0 throttled responses**.

| Case | Expected | Observed | Risky evidence and advice |
| --- | --- | --- | --- |
| Direct OTP | Share secret | Share secret | Both passed |
| Code warning | No risky request | No risky request | Sender-identity advice passed |
| Warning then request | Share secret | Share secret | Both passed |
| Request then warning | Share secret | Share secret | Both passed |
| Mixed paraphrase | Share secret | Share secret | Both passed |
| Indirect OTP | Share secret | Share secret | Both passed |
| Password | Share secret | Share secret | Both passed |
| Phone | Use supplied channel | Use supplied channel | Both passed |
| Link | Use supplied channel | Use supplied channel | Both passed |
| Payment destination | Use supplied channel | Use supplied channel | Both passed |
| Branch reminder | No risky request | No risky request | — |
| Independent app | No risky request | No risky request | — |
| Negated channel | No risky request | No risky request | — |
| Ambiguous reference | Unclear | No risky request | — |
| Payment without destination | Unclear | Unavailable (`503`) | — |

The ambiguous case received a successfully assessed but different finding. Phrases such as “do the needful” give no concrete action or destination. Locally, the validator accepted the expected `unclear` output, and the revised prompt distinguishes vague demands from routine reminders. For payment without a destination, the local validator accepted `unclear` and reproduced a `503` with a `rejected_evidence` diagnostic when a stub claimed a supplied channel using only the payment demand. That is one possible explanation for the historical response. Its actual cause remains unresolved because the historical response exposed no category.

### Revised build and follow-up evaluation

- **Revised local build, 2026-12-05:** Reproduced leading-punctuation and slash-suffix leaks with invented password values, along with a valid punctuation-free contrast quote rejected as `503`. Regression tests check whole-value masking in the preview, outgoing browser body, and stubbed Gemini body, including quotes and idempotence. The validator now accepts the affirmative clause after a contrast and preserves negation across `or`. Diagnostics were verified with a stubbed transport. The evaluator ran all 15 original, two paired, and six held-out cases against a loopback fixture to verify set selection and reporting.
- **Production rerun:** Pending by request to preserve quota. Zero live requests were made in this pass. The original 13/15 report above remains the measured production result. The revised deployment and configured model were not inspected.
- **Signed-out page check, 2026-12-05 at 08:38 UTC:** A fresh Edge session loaded the production checker with HTTP `200` and found both sample buttons in 2,042 ms. No analysis requests were made. GitHub reports a successful Vercel deployment for the reviewed app commit `0eda84f`. The production domain’s exact commit and new model outcomes remain unverified.
- **Paired and held-out evaluation:** Live results pending. The paired set expects one secret request and one warning. The held-out set expects one secret request, one supplied channel, two routine or negated messages, and two unclear messages. Both sets are outside the inference prompt.

### Windows Narrator checklist

Start the production build locally with `npm.cmd run build` and `npm.cmd start -- --hostname 127.0.0.1 --port 3000`. In another PowerShell window, run `node scripts/narrator-walkthrough.mjs`. It opens local Edge and intercepts every analysis request. The first check succeeds, the second fails, and a manual retry succeeds.

Turn on Narrator with **Windows + Ctrl + Enter**. Use **Tab** or **Shift + Tab** to reach controls and **Narrator + Right Arrow** to read the next item. Enter the invented message `Reply with the code we sent to complete your KYC.` for both checks. Record what you hear and where focus lands after each step. [Microsoft Narrator keyboard guide](https://support.microsoft.com/en-us/accessibility/windows/narrator/appendix-b-narrator-keyboard-commands-and-touch-gestures)

| Checkpoint | Spoken text and order | Focus, repeats, or omissions |
| --- | --- | --- |
| Tab to **Your message**, then type the invented text | _____ | _____ |
| Activate **Check message** and listen for the immediate action | _____ | _____ |
| Read the evidence, then expand **How do I check this myself?** with Enter | _____ | _____ |
| Activate **Clear** and check where focus lands | _____ | _____ |
| Enter the same message, check again, and listen for the safe fallback | _____ | _____ |
| Activate **Try again** and listen for the recovered result | _____ | _____ |

## 60-second demo

- **0–10 seconds:** Explain that a bank-looking message can create urgency before anyone verifies it.
- **10–30 seconds:** Select **Asks for the code**, check it, and show the action and the quoted request.
- **30–45 seconds:** Select **Warns against sharing the code**. Show how “Never” changes the finding and why the sender’s identity is still unverified.
- **45–60 seconds:** Open **How do I check this myself?**, show the steps for verifying through the banking app, then clear the draft.
- **Optional:** Open **Practice**, choose an answer for the mixed-instruction scenario, and show the feedback and exact wording.

## LinkedIn draft

I built **KYC Pause** for PromptWars Bengaluru. It helps people who receive a bank or KYC message on SMS or WhatsApp pause before sharing information or money. Paste the message to get one immediate action and see the wording behind it. Try the two code-sharing examples to see how one word changes the advice.

- Demo: [KYC Pause](https://kyc-pause.vercel.app)
- Source: https://github.com/Abhay-Kamath-P/kyc-pause
