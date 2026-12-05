import { z } from "zod";

export const MAX_MESSAGE = 2000;
export const MAX_BODY_BYTES = 8192;
export const findings = [
  "request_to_share_secret",
  "request_to_use_supplied_channel",
  "no_risky_request_identified",
  "unclear",
] as const;

export const findingSchema = z.enum(findings);
export type Finding = z.infer<typeof findingSchema>;
export const positiveFindings = [findings[0], findings[1]] as const;

export function validateMessage(message: string) {
  if (!message.trim()) return "Paste a message or choose an example to check.";
  if ([...message].length > MAX_MESSAGE) return "Shorten the message to 2,000 characters or fewer.";
  return null;
}

export const requestSchema = z.strictObject({ message: z.string() });

const unavailableSchema = z.strictObject({
  status: z.literal("unavailable"),
  action: z.string(),
  retryable: z.literal(true),
});

export const responseSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("assessed"),
    finding: findingSchema,
    action: z.string(),
    explanation: z.string(),
    evidence: z.string().min(1).nullable(),
  }),
  unavailableSchema,
  z.strictObject({ status: z.literal("invalid"), error: z.string() }),
  z.strictObject({ status: z.literal("rate_limited"), error: z.string() }),
]).refine(
  (result) => result.status !== "assessed" ||
    (result.finding !== positiveFindings[0] && result.finding !== positiveFindings[1]) ||
    result.evidence !== null,
  { message: "Positive findings require evidence.", path: ["evidence"] },
);

export type AnalysisResponse = z.infer<typeof responseSchema>;

export const unavailable = {
  status: "unavailable",
  action: "We couldn’t assess this message. Open your banking app yourself to check the request.",
  retryable: true,
} as const;

export const rateLimited = {
  status: "rate_limited",
  error: "Too many checks. Wait a minute, then try again.",
} as const;
