import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import { maskMessage } from "../lib/mask.ts";
import { evaluationCases } from "./evaluation-cases.mjs";
import { heldOutCases, pairedCases } from "./follow-up-cases.mjs";

const { positionals: [baseUrl, model, ...extra], values } = parseArgs({
  allowPositionals: true,
  options: {
    "pace-ms": { type: "string", default: "7000" },
    case: { type: "string" },
    set: { type: "string", default: "original" },
    revision: { type: "string" },
  },
});
const pace = Number(values["pace-ms"]);
const sets = new Map([["original", evaluationCases], ["pairs", pairedCases], ["held-out", heldOutCases]]);
const selected = sets.get(values.set) ?? [];
const cases = values.case === undefined ? selected : selected.filter(({ id }) => id === values.case);
if (!baseUrl || extra.length || !/^\d+$/.test(values["pace-ms"]) || !Number.isSafeInteger(pace) || pace > 2147483647 || !cases.length) {
  console.error("Usage: node scripts/check-live.mjs <app-url> [configured-model] [--set original|pairs|held-out] [--revision <verified-revision>] [--pace-ms 7000] [--case <case-id>]");
  process.exit(1);
}

const url = new URL("/api/analyze", baseUrl);
if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
  throw new Error("Pass an HTTP(S) app URL without credentials.");
}

const risky = new Set(["request_to_share_secret", "request_to_use_supplied_channel"]);
const knownFindings = new Set([...risky, "no_risky_request_identified", "unclear"]);
const counts = { passed: 0, missedRisky: 0, falseAlarms: 0, otherMismatches: 0, unavailable: 0, throttled: 0 };
const assessedTimes = [];
const failedTimes = [];

async function check(testCase) {
  const message = maskMessage(testCase.input);
  const start = performance.now();
  let status;
  let result;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    status = response.status;
    if (status === 200) result = await response.json();
    else void response.body?.cancel().catch(() => {});
  } catch {
    // Report transport failures without emitting the exception, payload, or response.
  }
  const ms = Math.round(performance.now() - start);
  return { status, result, ms, message };
}

function summarizeLatency(times) {
  if (!times.length) return { count: 0, medianMs: null, slowestMs: null };
  const sorted = times.toSorted((a, b) => a - b);
  const left = sorted[Math.floor((sorted.length - 1) / 2)];
  const right = sorted[Math.floor(sorted.length / 2)];
  return { count: sorted.length, medianMs: (left + right) / 2, slowestMs: sorted.at(-1) };
}

console.log(JSON.stringify({
  date: new Date().toISOString(), app: url.origin, set: values.set, configuredModel: model || "unknown",
  revision: values.revision ?? "unverified", sampleSize: cases.length, paceMs: pace,
}));
for (const [index, testCase] of cases.entries()) {
  if (index > 0 && pace > 0) await delay(pace);
  const { status, result, ms, message } = await check(testCase);
  const expected = testCase.expected;
  const observed = status === 200 && result?.status === "assessed" && knownFindings.has(result.finding) ? result.finding : null;
  let evidenceValid = null;
  let adviceMatches = null;
  let outcome;
  if (!observed) {
    outcome = status === 429 ? "throttled" : "unavailable";
    failedTimes.push(ms);
  } else {
    assessedTimes.push(ms);
    const quote = typeof result.evidence === "string" && result.evidence.length > 0 ? result.evidence : null;
    evidenceValid = (result.evidence === null ? !risky.has(observed) : Boolean(quote && message.includes(quote)))
      && (!testCase.quote || Boolean(quote?.includes(testCase.quote)));
    if (testCase.action || testCase.explanation) {
      adviceMatches = (!testCase.action || (typeof result.action === "string" && result.action.startsWith(testCase.action)))
        && (!testCase.explanation || (typeof result.explanation === "string" && result.explanation.includes(testCase.explanation)));
    }
    if (risky.has(expected) && !risky.has(observed)) outcome = "missedRisky";
    else if (!risky.has(expected) && risky.has(observed)) outcome = "falseAlarms";
    else outcome = expected === observed && evidenceValid && adviceMatches !== false ? "passed" : "otherMismatches";
  }
  counts[outcome]++;
  console.log(JSON.stringify({ case: testCase.id, expected, observed, evidenceValid, adviceMatches, outcome, http: status ?? null, ms }));
}

console.log(JSON.stringify({ ...counts, assessedLatency: summarizeLatency(assessedTimes), failedOrThrottledLatency: summarizeLatency(failedTimes) }));
if (counts.passed !== cases.length) process.exitCode = 1;
