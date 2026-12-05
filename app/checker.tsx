"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_MESSAGE, responseSchema, unavailable, validateMessage, type AnalysisResponse } from "../lib/contract";
import { maskMessage } from "../lib/mask";
import { connectionFailure, rateLimitFailure, type ConnectionFailure } from "../lib/recovery";
import { verificationAdvice, verificationSteps } from "../lib/verification";

const samples = [
  ["Asks for the code", "Reply with the code we sent to complete your KYC."],
  ["Warns against sharing the code", "Never reply with the code we sent to complete your KYC."],
] as const;

const labels = {
  request_to_share_secret: "Asks for private information",
  request_to_use_supplied_channel: "Asks you to use a supplied contact or link",
  no_risky_request_identified: "No risky request identified",
  unclear: "Request is unclear",
} as const;

function isOffline() {
  return navigator.onLine === false;
}

export function Checker() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AnalysisResponse | ConnectionFailure | null>(null);
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const maskedMessage = maskMessage(message);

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
    if (isOffline()) {
      setResult(connectionFailure(true));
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
        body: JSON.stringify({ message: maskedMessage }),
        signal: controller.signal,
        cache: "no-store",
      });
      const outcome = response.status === 429
        ? rateLimitFailure(response.headers.get("Retry-After"))
        : await response.json().then((body: unknown) => responseSchema.parse(body)).catch(() => unavailable);
      if (active.current === controller) setResult(outcome);
    } catch {
      if (active.current === controller) setResult(connectionFailure(isOffline()));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }

  const retryError = result?.status === "rate_limited" || result?.status === "connection_error";
  const error = result?.status === "invalid" || retryError ? result.error : null;
  const retry = result?.status === "unavailable" || retryError;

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
      {result?.status === "assessed" && (
        <details className="disclosure guidance">
          <summary>How do I check this myself?</summary>
          <ol>
            {verificationSteps[result.finding].map((step) => <li key={step}>{step}</li>)}
          </ol>
        </details>
      )}
      <div role="alert">
        {error && (
          <div className="result error" id="error-message">
            <p>{error}</p>
            {retryError && <p>{verificationAdvice}</p>}
          </div>
        )}
      </div>
      <p id="privacy" className="privacy">
        Google Gemini receives the masked text. Masking can miss personal details. Remove names and other sensitive or confidential
        information before checking. On the free tier, Google may use submitted text and responses to improve its services.
      </p>
      <details className="disclosure preview">
        <summary>Preview what gets sent</summary>
        {maskedMessage ? <pre className="preview-text" id="masked-preview">{maskedMessage}</pre> : <p className="preview-empty">No message to send yet.</p>}
      </details>
    </section>
  );
}
