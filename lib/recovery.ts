import type { AnalysisResponse } from "./contract";

export type ConnectionFailure = { status: "connection_error"; error: string };

export function connectionFailure(offline: boolean): ConnectionFailure {
  return {
    status: "connection_error",
    error: offline
      ? "You’re offline. Reconnect, then try again."
      : "The check couldn’t connect. Check your connection and try again.",
  };
}

const httpDate = /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/;

export function rateLimitFailure(retryAfter: string | null, now = Date.now()): Extract<AnalysisResponse, { status: "rate_limited" }> {
  const value = retryAfter?.trim() ?? "";
  const timestamp = httpDate.test(value) ? Date.parse(value) : NaN;
  const seconds = /^\d+$/.test(value)
    ? Number(value)
    : Number.isFinite(timestamp) && new Date(timestamp).toUTCString() === value
      ? Math.max(0, Math.ceil((timestamp - now) / 1000))
      : NaN;
  let guidance = "Wait a little, then try again.";
  if (Number.isSafeInteger(seconds)) {
    const unit = seconds >= 86400 ? "day" : seconds >= 3600 ? "hour" : seconds >= 60 ? "minute" : "second";
    const period = { day: 86400, hour: 3600, minute: 60, second: 1 };
    const duration = new Intl.NumberFormat("en", { style: "unit", unit, unitDisplay: "long" })
      .format(Math.ceil(seconds / period[unit]));
    guidance = seconds === 0 ? "You can try again now." : `Wait about ${duration}, then try again.`;
  }
  return { status: "rate_limited", error: `Too many checks. ${guidance}` };
}
