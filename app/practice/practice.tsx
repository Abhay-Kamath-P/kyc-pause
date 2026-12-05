"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { scenarios } from "./scenarios";

export function Practice() {
  const [index, setIndex] = useState(0);
  const [answerId, setAnswerId] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusQuestion = useRef(false);
  const scenario = scenarios[index];
  const answer = scenario.choices.find((choice) => choice.id === answerId);
  const safest = scenario.choices.find((choice) => choice.id === scenario.correctChoice);
  const isLast = index === scenarios.length - 1;

  useEffect(() => {
    if (focusQuestion.current) {
      focusQuestion.current = false;
      heading.current?.focus();
    }
  }, [index]);

  function goTo(next: number) {
    focusQuestion.current = true;
    setAnswerId(null);
    setIndex(next);
  }

  return (
    <section className="checker practice-card" aria-labelledby="practice-question">
      <p className="practice-progress" id="practice-progress">Scenario {index + 1} of {scenarios.length}</p>
      <figure className="practice-message">
        <figcaption>Fictional message</figcaption>
        <blockquote id="practice-message">{scenario.message}</blockquote>
      </figure>
      <h2 id="practice-question" ref={heading} tabIndex={-1} aria-describedby="practice-progress practice-message">
        What would you do next?
      </h2>
      <div className="practice-choices" role="group" aria-labelledby="practice-question">
        {scenario.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className="clear practice-choice"
            aria-disabled={Boolean(answer)}
            tabIndex={answer ? -1 : undefined}
            data-selected={answerId === choice.id}
            onClick={() => setAnswerId((current) => current ?? choice.id)}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true">
        {answer && (
          <div className="result practice-feedback">
            <h3>{answer.id === scenario.correctChoice ? "You chose the safest action." : "There’s a safer option."}</h3>
            {answer.feedback && <p>{answer.feedback}</p>}
            <p><strong className="practice-safest">Safest action</strong>{safest?.label}</p>
            <p>{scenario.explanation}</p>
            <figure>
              <figcaption>Wording to notice</figcaption>
              <blockquote>{scenario.evidence}</blockquote>
            </figure>
          </div>
        )}
      </div>
      {answer && (
        <div className="actions practice-actions">
          <button type="button" className="primary" onClick={() => goTo(isLast ? 0 : index + 1)}>
            {isLast ? "Practice again" : "Next scenario"}
          </button>
          {isLast && <Link className="clear practice-return" href="/" prefetch={false}>Check a message</Link>}
        </div>
      )}
    </section>
  );
}
