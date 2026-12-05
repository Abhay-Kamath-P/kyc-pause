# KYC Pause

KYC Pause helps someone who gets a bank or KYC message on SMS or WhatsApp decide what to do before sharing information or money. Paste the message or pick an example, run the check, read one immediate action, inspect the quoted wording, and clear the draft. An ordinary reminder still leaves the sender’s identity unverified.

## Run locally

Use Node.js 22 or 24 and npm. On Windows PowerShell, use `npm.cmd` if script execution blocks `npm.ps1`.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. For live analysis, copy `.env.example` to `.env.local`, set `GEMINI_API_KEY` using a Gemini project you control, and restart Next.js. The default model is `gemini-3.5-flash-lite`. Without a key, the app returns the retryable unavailable result.

```sh
npm test
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:browser
node scripts/check-live.mjs http://localhost:3000
```

Set `APP_TEST_PRODUCTION=1` after building to run browser checks against `next start`. Optionally set `PLAYWRIGHT_CHANNEL=msedge` to use installed Microsoft Edge. The browser suite runs with an empty Gemini key and intercepts responses only in the tests that need result or throttling fixtures. The live script sends six invented English messages and prints case names, status codes, and timings.

## Architecture and privacy

The browser validates and masks text before calling `POST /api/analyze`. The endpoint streams at most 8 KiB before parsing, validates exactly one string of at most 2,000 Unicode code points, and masks it again. It sends the masked text to Gemini in one server-side request with an eight-second deadline. Gemini returns a finding and evidence. The server validates the output and selects reviewed action and explanation text.

The API returns `200` with an assessed result, `400` for invalid input, `413` for oversized input, and `503` when analysis is unavailable. The app also handles a host `429`. Application responses use `Cache-Control: no-store`.

Drafts live in page memory until the user clears, changes, or reloads the page. Masking covers common identifying numbers, likely secret values and URL forms. It can miss names, unusual identifiers, and obfuscated URLs. Remove sensitive details before checking. Gemini receives the masked text. The app stores no history and emits no message bodies or model responses to its logs or analytics. The checker evaluates wording and cannot verify the sender’s identity. Keep optional provider request and response logging disabled for the project.

## Vercel release

1. With owner authorization, push the verified commits to the [KYC Pause GitHub repository](https://github.com/Abhay-Kamath-P/kyc-pause) and import that repository in Vercel as a Next.js project. Select Node.js 24, keep Vercel system environment variables exposed, and deploy with `KYC_WAF_VERIFIED` unset. The endpoint returns `503` while inference is disabled.
2. In **Firewall → Configure**, publish a custom rule matching method `POST` and path exactly `/api/analyze`. Use a fixed 60-second window keyed by IP with the default `429` block action. Start with a controlled limit of 2 requests and test three consecutive requests from one signed-out client using a short invented message. Verify that accepted requests reach the unavailable endpoint and the excess request returns `429`. Check the rule in Firewall traffic and verify the intended public host and direct production deployment URL. Restore the intended limit of 10 per minute and verify the published rule. [Vercel Firewall rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
3. Set the server-only `GEMINI_API_KEY` from a billing-enabled Gemini project, optionally set `GEMINI_MODEL`, and set `KYC_WAF_VERIFIED=true` in **Production**. Redeploy. From a signed-out browser, check both examples, paste freshly invented text, and reload to confirm the draft clears. Run `node scripts/check-live.mjs <production-url>` and record the outcomes and at least one measured request. If the rule is removed, disable the inference flag and redeploy before admitting public traffic.
4. Confirm that judges can open the public repository and deployed app, approve and publish the LinkedIn draft, and submit all three links on Hack2Skill.

## Judging evidence

The local review used a clean install from the lockfile. All 30 unit tests and three Edge browser tests against the production build passed. Lint, type checking, and the production build passed. The browser bundle contained neither the sentinel key used during the build nor the provider endpoint.

| Criterion | Evidence |
| --- | --- |
| Code quality | [Shared contract](lib/contract.ts), [masker](lib/mask.ts), and [Gemini adapter](lib/gemini.ts) separate validation, data handling, and provider I/O. Type checking and the production build passed locally. |
| Security | [Unit tests](tests/analysis.test.ts) cover malformed input, masking at the provider boundary, untrusted instructions, and quoted evidence. [Browser tests](tests/browser/checker.spec.ts) exercise inert rendering. [.env.example](.env.example) contains placeholders. |
| Efficiency | [Streamed body cap](lib/http.ts), [deadline and one call](lib/analysis.ts), and [double-submit control](app/checker.tsx) are implemented. Deployed latency depends on a public deployment. |
| Testing | The unit suite passed 30 checks, including the affirmative and negated code requests, paraphrases, reminders, ambiguity, quote rejection, timeout, and provider quota failure. [Live evaluation](scripts/check-live.mjs) remains pending project credentials. |
| Accessibility | Edge automation verified the 320-pixel viewport without horizontal overflow, visible focus, a keyboard-only check against the real local route, and populated status and alert regions. Axe reported zero violations on the checked result state. Manual screen-reader verification is pending. |
| Problem alignment | [Browser tests](tests/browser/checker.spec.ts) verify both samples and custom input use the same endpoint. The UI leads with a safe action and shows the wording behind it. |

## 60-second demo

- **0–10 seconds:** Explain that a bank-looking message can create urgency before anyone verifies it.
- **10–30 seconds:** Try the OTP request example. Show the action and the exact phrase asking for the code.
- **30–45 seconds:** Try the routine reminder. Point out that the sender’s identity is still unverified.
- **45–60 seconds:** Paste an invented message, run the check, and clear it. Show the privacy note.

## LinkedIn draft

I built **KYC Pause** for PromptWars Bengaluru. It helps people who receive a bank or KYC message on SMS or WhatsApp pause before sharing information or money. Paste the message to get one immediate action and see the wording behind it. Try the OTP request and routine reminder examples to see how the advice changes.

- Demo: [add verified Vercel URL]
- Source: https://github.com/Abhay-Kamath-P/kyc-pause
