# KYC Pause

## Product and scope

Build an English, mobile-first web app for a person who receives a bank or KYC message on SMS or WhatsApp. Help them pause before sharing data or money. The complete journey is paste → check → read one immediate action → inspect the wording behind it → clear. Provide two clearly labeled sample messages. Keep the submission original to this solo hackathon.

Use Next.js App Router, TypeScript, Gemini through a server-only adapter, and Vercel. Use a single repository and same-origin POST /api/analyze endpoint. Keep drafts in page memory. Accounts, message history, screenshot uploads, bank integration and link scanning are outside v1.

## Shared behavior

- Accept JSON with one string field named message. Limit it to 2,000 characters. Return actionable validation errors for blank or oversized input. Enforce a request body byte limit before parsing untrusted bodies.
- Define the shared response as a discriminated union. An assessed result carries a finding, reviewed action, explanation and evidence. Use findings request_to_share_secret, request_to_use_supplied_channel, no_risky_request_identified and unclear. Evidence is an exact substring of masked input, or null when no relevant phrase exists. Positive findings require evidence. An unavailable result carries independent verification advice and enables retry.
- Mask likely secret values and identifying numbers or URL components in the browser before submission and again on the server. Preserve negation and intent. Make masking idempotent. Explain its limits in the privacy note.
- Use at most one model request per accepted check. Disable SDK retries, enforce a deadline, validate the model schema and quote, and choose action text from reviewed application copy. Treat the message as untrusted data. Keep model tools disabled. Avoid numerical confidence scores and claims that a sender is genuine.
- In a request for an OTP, lead with “Keep the code private. Open your banking app yourself to check your KYC status.” For an ordinary reminder, explain that the sender’s identity is unverified. If analysis fails, say “We couldn’t assess this message. Open your banking app yourself to check the request.”
- Keep keys server-side. Render user and model text as inert text. Omit message bodies and model output from logs, analytics, persistent storage and error reports. Send Cache-Control: no-store on API responses. Apply a host-level or shared request limit before public paid inference. Document the actual setup and verify it. Process-local counters are insufficient across serverless instances.

## Evidence for the six judging criteria

| Criterion | Observable evidence |
|---|---|
| Code quality | Share schemas and masking logic across boundaries. Isolate the model adapter for deterministic tests. Keep instructions for clean install, local run, test and production build in the README. |
| Security | Verify that secrets stay off the client, disguised instructions in a message cannot select arbitrary advice, pasted links stay inert, and invalid payloads never reach the provider. Commit an example env file with placeholders. |
| Efficiency | Reject invalid input locally and server-side. Prevent double submission, bound body size and model latency, and measure at least one deployed request if deployment is available. |
| Testing | Pair “Reply with the code we sent” with “Never reply with the code we sent.” Exercise paraphrases, ordinary reminders, uncertainty, negation, invented evidence, timeout and quota failure. Mocked tests check application behavior. Separately record actual live model outcomes. |
| Accessibility | Use a native labeled form, visible keyboard focus, large controls, text status labels, high contrast and announced results/errors. Verify narrow mobile layout, keyboard flow and screen-reader announcements. Record manual checks accurately. |
| Problem statement alignment | A fresh visitor can paste a real message or try a sample, see a specific safe action and understand why before acting. Both paths use the same analysis service. |

## Delivery

Follow the three prompts in KYC-Pause-Prompts.md in order. Keep each intermediate state buildable. Reuse prior work and run relevant checks after every part. Report the files changed, commands run, results and outstanding dependencies. Distinguish mocked, live and unverified behavior. Keep sample fixtures confined to tests or clearly marked development previews. Preserve unrelated user files. Never commit credentials. The final submission requires a public GitHub repository, deployed project URL and LinkedIn post. Prepare external publication steps or drafts and obtain the owner's authorization before publishing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
