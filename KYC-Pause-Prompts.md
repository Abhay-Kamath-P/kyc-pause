# Three Codex prompts for KYC Pause

Run these in order in the same workspace. Each block is a standalone prompt. The parts share code and should be run sequentially. If time is short, verify model access and hosting credentials during Part 1 so deployment issues surface early.

## Part 1 — Frontend and shared contract

```text
Read the root AGENTS.md. Implement Part 1 of KYC Pause in this workspace. Inspect existing files first. Set up a minimal Next.js App Router and TypeScript project, lock dependencies, and define the shared request/result schemas and reusable masking function specified in AGENTS.md. Coordinate exact field names and HTTP statuses in the contract for the next part.

Build the mobile-first checker with paste, two contrasting samples, Check message, clear, loading, result, error and retry. Both samples must fill the same editable field and submit via the same real POST /api/analyze flow as pasted messages. Show action first and masked evidence second. Use native controls, visible focus, large targets and announced status. Clearing during an in-flight request must prevent an old result from reappearing. Include a clearly worded privacy note. Until Part 2 wires Gemini, return an explicit unavailable response from the route. Use test fixtures to exercise result rendering.

Test masking twice, validation, safe text rendering, double submission and the key UI states. Run the relevant tests, type check and production build. Check availability of hosting/model configuration without printing secrets. Hand off the exact API contract, checks run and any missing prerequisites.
```

## Part 2 — Backend, AI and security

```text
Read AGENTS.md and inspect Part 1's contract, UI and tests. Implement the real POST /api/analyze endpoint and server-only Gemini adapter. Preserve the existing frontend contract and keep the model configurable through server environment settings. Enforce body and character limits, validate input, mask again, bound provider latency and make at most one model call. Request a structured finding and evidence. Validate both, including exact quote membership for positive findings. Keep decisions about displayed advice in reviewed application code. Implement explicit unavailable, validation and rate-limit responses that the UI can display. Configure a shared rate limiter or document a concrete host-level rule for activation and verification in Part 3. Keep secrets and message content out of logs. Add placeholder environment documentation.

Write deterministic tests for malformed and over-limit inputs, secret masking at the provider boundary, negation, unclear input, malicious instructions, invalid model output, unrelated or invented evidence, timeout, quota failure and rate limiting. Explain which semantic errors still require live evaluation. With a configured key, run a small live check using invented messages only, including the paired code-sharing examples from AGENTS.md. If credentials are missing, finish independent checks and identify what the owner must configure. Run the suite and production build. Hand off setup, results and remaining deployment work.
```

## Part 3 — Integration, deployment and judging evidence

```text
Read AGENTS.md and inspect the completed frontend and backend. Run an end-to-end review from a clean install. Fix integration issues. Exercise the normal mobile journey, both samples, custom text, keyboard-only use, clear/retry and provider failure. Check narrow viewport layout, contrast and accessible announcements. Run unit and browser tests, lint, type checks and production build. Record actual outcomes and distinguish automated accessibility checks from manual screen-reader verification.

Prepare Vercel deployment from the same repository. Configure or verify server-only secrets and a shared or host-level rate limit for the public AI endpoint. If an authorized deployment target is connected, deploy and verify the public URL signed out with a fresh invented message, both contrast cases, a refresh and a check that the rate limit is enforced using a controlled test threshold. Restore the intended production threshold after testing. Verify that the deployed path uses real inference. Otherwise finish the deployable build and give the exact remaining account or environment steps. Never print keys or present localhost as a deployed URL.

Finish a concise README with the problem, architecture, reproducible commands, privacy limits, deployment settings and a six-row judging evidence table pointing to real code, tests and observed results. Include a 60-second demo sequence. Return verified links where available, a draft LinkedIn post and any owner actions for submission. Obtain explicit authorization before making the repository public or posting to LinkedIn. Do not fabricate links, scores, test outcomes or manual checks.
```
