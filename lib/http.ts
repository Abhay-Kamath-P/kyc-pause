import { MAX_BODY_BYTES, MAX_MESSAGE, requestSchema, validateMessage, type AnalysisResponse } from "./contract";

const oversized = "This request is too large. Shorten the message and try again.";
const malformed = "Send one message as text and try again.";

export function json(body: AnalysisResponse, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function readMessage(request: Request): Promise<string | Response> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return json({ status: "invalid", error: oversized }, 413);
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json" || !request.body) {
    return json({ status: "invalid", error: malformed }, 400);
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let raw = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        return json({ status: "invalid", error: oversized }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    const payload = requestSchema.safeParse(JSON.parse(raw));
    if (!payload.success) return json({ status: "invalid", error: malformed }, 400);
    const { message } = payload.data;
    if ([...message].length > MAX_MESSAGE) {
      return json({ status: "invalid", error: "Shorten the message to 2,000 characters or fewer." }, 413);
    }
    const error = validateMessage(message);
    return error ? json({ status: "invalid", error }, 400) : message;
  } catch {
    return json({ status: "invalid", error: malformed }, 400);
  } finally {
    reader.releaseLock();
  }
}
