# KYC Pause

KYC Pause helps someone who gets a bank or KYC message on SMS or WhatsApp decide what to do before sharing information or money. Paste the message or pick an example, run the check, read one immediate action, inspect the quoted wording, and clear the draft. An ordinary reminder still leaves the sender’s identity unverified.

## Run locally

Use Node.js 22 or 24 and npm. On Windows PowerShell, use `npm.cmd` if script execution blocks `npm.ps1`.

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
npm run test:browser
node scripts/check-live.mjs http://localhost:3000 gemini-3.5-flash-lite
```

Set `APP_TEST_PRODUCTION=1` after building to run browser checks against `next start`. Optionally set `PLAYWRIGHT_CHANNEL=msedge` to use installed Microsoft Edge. The browser suite runs with an empty Gemini key and intercepts responses only in the tests that need result or throttling fixtures. The live script sends eight invented English messages. It prints the UTC run date, the model name you supply from the deployment settings, and per-case outcomes, HTTP status, and elapsed time.

## Architecture and privacy

The browser validates and masks text before calling `POST /api/analyze`. The endpoint streams at most 8 KiB before parsing, validates exactly one string of at most 2,000 Unicode code points, and masks it again. It sends the masked text to Gemini in one server-side request with an eight-second deadline. Gemini returns a finding and evidence. The server validates the output and selects reviewed action and explanation text.

The API returns `200` with an assessed result, `400` for invalid input, `413` for oversized input, and `503` when analysis is unavailable. The app also handles a host `429`. Application responses use `Cache-Control: no-store`.

Drafts live in page memory until the user clears or reloads the page. **Preview what gets sent** shows the exact masked text the browser sends on Check. Opening the preview works locally. Masking covers common identifying numbers, likely secrets, and common URL forms. It can miss names, unusual identifiers, and obfuscated URLs. Remove those details before checking. Gemini receives the masked text. The app stores no history and emits no message bodies or model responses to its logs or analytics. The checker evaluates wording and cannot verify the sender’s identity.

Use invented messages for the free-tier demo. Under Google’s Unpaid Services terms, Google may use inputs and outputs to improve its services, and human reviewers may process them. Keep sensitive, confidential, and personal information out of free-tier requests. Google requires Paid Services for API clients made available to users in the EEA, Switzerland, or the UK. Verify eligibility for the intended demo audience before enabling inference. [Gemini API terms](https://ai.google.dev/gemini-api/terms)

## Vercel release

1. With owner authorization, push the verified commits to the [KYC Pause GitHub repository](https://github.com/Abhay-Kamath-P/kyc-pause) and import that repository in Vercel as a Next.js project. Select Node.js 24, keep Vercel system environment variables exposed, and deploy with `KYC_WAF_VERIFIED` unset. The endpoint returns `503` while inference is disabled.
2. In **Firewall → Configure**, publish a custom rule matching method `POST` and path exactly `/api/analyze`. Use a fixed 60-second window keyed by IP with the default `429` block action. Start with a controlled limit of 2 requests and test three consecutive requests from one signed-out client using a short invented message. Verify that accepted requests reach the unavailable endpoint and the excess request returns `429`. Check the rule in Firewall traffic and verify the intended public host and direct production deployment URL. Restore the intended limit of 10 per minute and verify the published rule. [Vercel Firewall rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
3. In **Production** only, set the server-only `GEMINI_API_KEY` for the eligible free-tier demo project, optionally set `GEMINI_MODEL`, and set `KYC_WAF_VERIFIED=true` after verifying the rule. Redeploy. On Vercel, inference requires `VERCEL_ENV=production` and the firewall flag. If the rule is removed, disable the flag and redeploy before admitting public traffic.
4. In the Vercel project’s **Overview**, confirm the active deployment is **Production** and shows the intended Git commit. Give judges the production domain listed in **Settings → Domains** that routes to this deployment. Open it signed out to verify access. Check both examples and freshly invented text, then reload to verify the draft clears. Run `node scripts/check-live.mjs <production-url> <configured-model>` and record the UTC date, configured model, actual outcomes, and timings. [Vercel deployments](https://vercel.com/docs/deployments) · [Vercel domains](https://vercel.com/docs/domains/working-with-domains)
5. Confirm that judges can open the public repository and production URL, approve and publish the LinkedIn draft, and submit all three links on Hack2Skill.

## Judging evidence

- **Local review, 2026-12-05:** Lint, type checking, the production build, 38 unit tests, and three Edge browser tests against the build passed. Assessed and throttled browser responses used fixtures. The keyboard-only fallback test exercised the real local route with Gemini disabled. Axe reported zero violations on the checked result state.
- **Live production:** Pending. No authorized production URL or model access was available. Signed-out reachability, the Vercel Firewall rule, live classifications, and deployed latency still need verification.
- **Manual accessibility:** A screen-reader session remains pending. Automated keyboard and accessibility results are listed separately.

| Criterion | Evidence |
| --- | --- |
| Code quality | [Shared contract](lib/contract.ts), [masker](lib/mask.ts), and [Gemini adapter](lib/gemini.ts) separate validation, data handling, and provider I/O. Type checking and the production build passed locally. |
| Security | [Unit tests](tests/analysis.test.ts) cover malformed input, masking at the provider boundary, untrusted instructions, and quoted evidence. [Browser tests](tests/browser/checker.spec.ts) exercise inert rendering. [.env.example](.env.example) contains placeholders. |
| Efficiency | [Streamed body cap](lib/http.ts), [deadline and one call](lib/analysis.ts), and [double-submit control](app/checker.tsx) are implemented. Deployed latency depends on a public deployment. |
| Testing | [Provider stubs](tests/analysis.test.ts) cover grouped digits, Devanagari digits, labeled passwords, warnings, and mixed instructions in both orders. [Live evaluation](scripts/check-live.mjs) also includes a branch reminder and remains pending authorized model access and a production URL. |
| Accessibility | Edge automation covers the 320-pixel viewport, visible focus, a keyboard-only check against the real local route, keyboard disclosure, and status and alert regions. Manual screen-reader verification is pending. |
| Problem alignment | [Browser tests](tests/browser/checker.spec.ts) verify both samples and custom input use the same endpoint. The UI leads with a safe action and shows the wording behind it. |

## 60-second demo

- **0–10 seconds:** Explain that a bank-looking message can create urgency before anyone verifies it.
- **10–30 seconds:** Select **Asks for the code** and check it. Show the action and the exact phrase asking for the code.
- **30–45 seconds:** Select **Warns against sharing the code** and check it. Show how “Never” changes the finding and point out that the sender’s identity is still unverified.
- **45–60 seconds:** Paste invented text with a grouped OTP, open **Preview what gets sent**, and show the masked digits. Clear the message.

## LinkedIn draft

I built **KYC Pause** for PromptWars Bengaluru. It helps people who receive a bank or KYC message on SMS or WhatsApp pause before sharing information or money. Paste the message to get one immediate action and see the wording behind it. Try the two code-sharing examples to see how one word changes the advice.

- Demo: [add verified Vercel URL]
- Source: https://github.com/Abhay-Kamath-P/kyc-pause
