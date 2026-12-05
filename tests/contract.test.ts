import { describe, expect, it } from "vitest";
import { validateMessage } from "../lib/contract";
import { readMessage } from "../lib/http";
import { maskMessage } from "../lib/mask";

describe("message validation and masking", () => {
  it("rejects empty and oversized messages with actionable instructions", () => {
    expect(validateMessage("  ")).toMatch(/paste/i);
    expect(validateMessage("x".repeat(2001))).toMatch(/shorten/i);
    expect(validateMessage("🙂".repeat(2000))).toBeNull();
  });

  it("masks identifiers and secrets twice without losing the request or negation", () => {
    const raw = "Never reply with OTP 123456 or CVV: 123. Call +91 98450 12345 or visit https://demo.example/check?ref=9932. PAN ABCDE1234F. Write to user@example.com.";
    const masked = maskMessage(raw);
    expect(masked).toContain("Never reply with OTP");
    expect(masked).toContain("Call");
    expect(masked).toContain("visit [url]");
    expect(masked).not.toMatch(/123|98450|example|ABCDE|user@/);
    expect(maskMessage(masked)).toBe(masked);
    expect(maskMessage("Reply with the code we sent")).toBe("Reply with the code we sent");
    expect(maskMessage("OTP: Never reply with your code.")).toBe("OTP: Never reply with your code.");
  });

  it("never expands a message at the character limit", () => {
    const message = "CVV: 123; OTP 123456; a.in; a@b; ".repeat(100).slice(0, 2000);
    expect(maskMessage(message).length).toBeLessThanOrEqual(2000);
  });

  it("masks Unicode decimal digits separated by Unicode spaces", () => {
    const message = "Your OTP is 𝟣𝟤𝟥\u202f\u202f𝟦𝟧𝟨. Never share your password.";
    const masked = maskMessage(message);
    expect(masked).toBe("Your OTP is •••. Never share your password.");
    expect(maskMessage(masked)).toBe(masked);
  });
});

describe("request envelope", () => {
  const request = (body: string) => new Request("https://local.test/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
  });

  it.each(["{", "null", '{"message":2}', '{"message":"yes","extra":true}', '{"message":"  "}'])(
    "rejects invalid input %s",
    async (body) => {
      const response = await readMessage(request(body)) as Response;
      expect(response.status).toBe(400);
      expect(response.headers.get("cache-control")).toBe("no-store");
    },
  );

  it("bounds bytes before decoding and validates the character cap", async () => {
    expect((await readMessage(request("x".repeat(8193))) as Response).status).toBe(413);
    expect((await readMessage(request(JSON.stringify({ message: "🙂".repeat(2001) }))) as Response).status).toBe(413);
    expect(await readMessage(request('{"message":"Keep the code private"}'))).toBe("Keep the code private");
  });
});
