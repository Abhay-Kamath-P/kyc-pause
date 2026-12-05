"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_MESSAGE, rateLimited, responseSchema, unavailable, validateMessage, type AnalysisResponse } from "../lib/contract";
import { maskMessage } from "../lib/mask";

const samples = [
  ["OTP request", "Your KYC expires today. Reply with the code we sent to keep your account active."],
  ["Routine reminder", "Your KYC review is due next month. You can check your status in the banking app you already use."],
] as const;

const labels = {
  request_to_share_secret: "Asks for private information",
  request_to_use_supplied_channel: "Asks you to use a supplied contact or link",
  no_risky_request_identified: "No risky request identified",
  unclear: "Request is unclear",
} as const;

export function Checker() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => active.current?.abort(), []);

  function reset(nextMessage: string) {
    active.current?.abort();
    active.current = null;
    setPending(false);
    setMessage(nextMessage);
    setResult(null);
  }

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current) return;
    const error = validateMessage(message);
    if (error) {
      setResult({ status: "invalid", error });
      input.current?.focus();
      return;
    }

    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setResult(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: maskMessage(message) }),
        signal: controller.signal,
        cache: "no-store",
      });
      const parsed = response.status === 429
        ? rateLimited
        : responseSchema.parse(await response.json());
      if (active.current === controller) setResult(parsed);
    } catch {
      if (active.current === controller) setResult(unavailable);
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }

  const error = result?.status === "invalid" || result?.status === "rate_limited" ? result.error : null;
  const retry = result?.status === "unavailable" || result?.status === "rate_limited";

  return (
    <section className="checker" aria-label="Message checker">
      <form onSubmit={check} noValidate>
        <div className="input-heading">
          <label htmlFor="message">Your message</label>
          <span id="count">{[...message].length.toLocaleString("en")} / {MAX_MESSAGE.toLocaleString("en")}</span>
        </div>
        <textarea
          id="message"
          ref={input}
          rows={5}
          value={message}
          placeholder="Paste the message you received…"
          aria-describedby={result?.status === "invalid" ? "count privacy error-message" : "count privacy"}
          aria-invalid={result?.status === "invalid" || undefined}
          onChange={(event) => reset(event.target.value)}
        />
        <div className="samples">
          <span>Try an example</span>
          {samples.map(([name, example]) => (
            <button key={name} type="button" className="sample" onClick={() => {
              reset(example);
              input.current?.focus();
            }}>{name}</button>
          ))}
        </div>
        <div className="actions">
          <button type="submit" className="primary" disabled={pending}>
            {pending ? "Checking…" : retry ? "Try again" : "Check message"} <span aria-hidden="true">→</span>
          </button>
          <button type="button" className="clear" onClick={() => {
            reset("");
            input.current?.focus();
          }}>Clear</button>
        </div>
      </form>

      <div role="status" aria-live="polite" aria-atomic="true">
        {pending && <p className="sr-only">Checking your message.</p>}
        {result?.status === "assessed" && (
          <div className="result">
            <h2>{result.action}</h2>
            <p className="finding">{labels[result.finding]}</p>
            <p>{result.explanation}</p>
            {result.evidence && (
              <figure>
                <figcaption>Wording in the message</figcaption>
                <blockquote>{result.evidence}</blockquote>
              </figure>
            )}
          </div>
        )}
        {result?.status === "unavailable" && <p className="result">{result.action}</p>}
      </div>
      <div role="alert">{error && <p className="result error" id="error-message">{error}</p>}</div>
      <p id="privacy" className="privacy">
        The app masks likely codes, identifying numbers and links before sending the message to its server for analysis by Google Gemini.
        Masking can miss personal details. Remove names and other sensitive information before checking. The app keeps no message history.
      </p>
    </section>
  );
}
