import { z } from "zod";
import { AnalysisFailure, type AnalysisFailureCategory } from "./analysis-failure";
import { findingSchema, type AnalysisResponse, type Finding, unavailable } from "./contract";
import { json, readMessage } from "./http";
import { maskMessage } from "./mask";

export const modelResultSchema = z.strictObject({
  finding: findingSchema,
  evidence: z.string().min(1).max(600).nullable(),
});

type Provider = (masked: string, signal: AbortSignal) => Promise<unknown>;

const secret = /\b(?:o[ .-]?t[ .-]?p|one[ -]time (?:password|code|passcode|pin)|(?:verification |security |pass|access )?codes?|passcode|password|pin|cvv|card (?:details|number)|banking details|account (?:details|number)|identity (?:details|number)|aadhaar|pan|credentials)\b/i;
const send = /\b(?:reply|send|forward|share|give|enter|submit|provide|return|text|read out|type|key in|tell|confirm|reveal|disclose|include|pass (?:it|on|along)|respond|upload|supply|hand over|let (?:us|me) know)\b/i;
const channel = /\b(?:link|url|number|phone|wallet|payment address|upi id|whatsapp|site|page|account|address|agent|code)\b|\[(?:url|…)\]/i;
const direct = /\b(?:open|go to|go through|visit|click|tap|use|call|phone|contact|dial|message|text|reach|whatsapp|pay|transfer|send|scan|reply|follow|navigate)\b/i;
const negative = /\b(?:never|do not|don't|don’t|must not|should not|shouldn't|avoid|refrain from|not to|no need to|won't ask|will not ask|without)\b/i;
// Contrast can reset scope. Coordinators such as “or” keep an earlier prohibition.
const clauseBoundary = /[.!?;\n]|(?:,\s*|\s+)(?:but|yet)\s+/i;
const otp = /\b(?:o[ .-]?t[ .-]?p|codes?|one[ -]time (?:password|pin)|passcode)\b/i;

const advice: Record<Finding, Omit<Extract<AnalysisResponse, { status: "assessed" }>, "status" | "finding" | "evidence">> = {
  request_to_share_secret: {
    action: "Keep your private information to yourself. Open your banking app yourself to check your KYC status.",
    explanation: "The message asks you to share private information. You can check your KYC status independently.",
  },
  request_to_use_supplied_channel: {
    action: "Use your banking app to check the request. Avoid the contact, link, or payment details in this message.",
    explanation: "The message directs you to a destination it supplies. Open your banking app independently.",
  },
  no_risky_request_identified: {
    action: "Open your banking app yourself if you want to check your KYC status.",
    explanation: "No risky request was identified in the wording. The sender’s identity is unverified.",
  },
  unclear: {
    action: "Pause and open your banking app yourself to check the request.",
    explanation: "The wording gives too little information to determine what the sender wants you to do safely.",
  },
};

function supportsFinding(message: string, quote: string, finding: Finding) {
  if (finding !== "request_to_share_secret" && finding !== "request_to_use_supplied_channel") return true;
  const matchesIntent = finding === "request_to_share_secret"
    ? send.test(quote) && secret.test(quote)
    : direct.test(quote) && channel.test(quote);
  if (!matchesIntent || negative.test(quote)) return false;

  // Check each occurrence so a quote that drops “Never” cannot turn a warning
  // into a positive finding. A separate affirmative occurrence can still count.
  let index = message.indexOf(quote);
  while (index !== -1) {
    const prefix = message.slice(0, index).split(clauseBoundary).at(-1) ?? "";
    if (!negative.test(prefix)) return true;
    index = message.indexOf(quote, index + quote.length);
  }
  return false;
}

function assessed(message: string, candidate: unknown): AnalysisResponse {
  const result = modelResultSchema.safeParse(candidate);
  if (!result.success) throw new AnalysisFailure("malformed_model_output");
  const { finding, evidence } = result.data;
  if (evidence !== null && (!evidence.trim() || !message.includes(evidence) || !supportsFinding(message, evidence, finding))) {
    throw new AnalysisFailure("rejected_evidence");
  }
  if (evidence === null && (finding === "request_to_share_secret" || finding === "request_to_use_supplied_channel")) {
    throw new AnalysisFailure("rejected_evidence");
  }
  const copy = advice[finding];
  const action = finding === "request_to_share_secret" && evidence && otp.test(evidence)
    ? "Keep the code private. Open your banking app yourself to check your KYC status."
    : copy.action;
  return { status: "assessed", finding, evidence, action, explanation: copy.explanation };
}

export function createAnalyzeHandler(provider: Provider, deadlineMs = 8000, report?: (category: AnalysisFailureCategory) => void) {
  return async function analyze(request: Request) {
    const message = await readMessage(request);
    if (message instanceof Response) return message;

    const masked = maskMessage(message);
    const deadline = AbortSignal.timeout(deadlineMs);
    const signal = AbortSignal.any([request.signal, deadline]);
    try {
      signal.throwIfAborted();
      const candidate = await provider(masked, signal);
      signal.throwIfAborted();
      return json(assessed(masked, candidate), 200);
    } catch (error) {
      if (!request.signal.aborted) {
        report?.(deadline.aborted ? "provider_timeout" : error instanceof AnalysisFailure ? error.category : "upstream_failure");
      }
      return json(unavailable, 503);
    }
  };
}
