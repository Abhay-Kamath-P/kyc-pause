import { expect, it } from "vitest";
import { connectionFailure, rateLimitFailure } from "../lib/recovery";
import { findings } from "../lib/contract";
import { verificationSteps } from "../lib/verification";

const now = Date.UTC(2026, 11, 5, 10);

it.each([
  ["45", "Wait about 45 seconds"],
  ["120", "Wait about 2 minutes"],
  [new Date(now + 90000).toUTCString(), "Wait about 2 minutes"],
  [new Date(now - 1000).toUTCString(), "You can try again now"],
  ["0", "You can try again now"],
  [null, "Wait a little"],
  ["-10", "Wait a little"],
  ["2.5", "Wait a little"],
  ["123e5", "Wait a little"],
  ["Sat, 32 Dec 2026 10:00:00 GMT", "Wait a little"],
])("handles Retry-After %s", (header, instruction) => {
  expect(rateLimitFailure(header, now)).toMatchObject({ status: "rate_limited", error: expect.stringContaining(instruction) });
});

it("uses offline copy only when the browser reports it is offline", () => {
  expect(connectionFailure(true).error).toContain("Reconnect");
  expect(connectionFailure(false).error).toContain("couldn’t connect");
});

it("has distinct, reviewed verification steps for every finding", () => {
  expect(Object.keys(verificationSteps)).toEqual([...findings]);
  expect(verificationSteps.request_to_share_secret[0]).toContain("Keep the code");
  expect(verificationSteps.request_to_use_supplied_channel).toEqual([
    "Open the banking app you normally use.",
    "Use the support option inside that app to check the request.",
  ]);
  expect(verificationSteps.no_risky_request_identified[1]).toContain("notifications");
  expect(verificationSteps.unclear[0]).toContain("Pause");
});
