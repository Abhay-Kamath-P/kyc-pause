import { expect, it } from "vitest";
import { scenarios } from "../app/practice/scenarios";

it("has three distinct scenarios and varies the safest choice position", () => {
  expect(scenarios).toHaveLength(3);
  expect(new Set(scenarios.map(({ id }) => id)).size).toBe(3);
  expect(new Set(scenarios.map((scenario) => scenario.choices.findIndex(({ id }) => id === scenario.correctChoice))).size).toBe(3);
});

it.each(scenarios)("$id has one correct choice and quotes the fictional message exactly", (scenario) => {
  expect(scenario.choices).toHaveLength(3);
  expect(new Set(scenario.choices.map(({ id }) => id)).size).toBe(3);
  expect(scenario.choices.filter(({ id }) => id === scenario.correctChoice)).toHaveLength(1);
  expect(scenario.evidence.trim()).not.toBe("");
  expect(scenario.message).toContain(scenario.evidence);
  for (const choice of scenario.choices.filter(({ id }) => id !== scenario.correctChoice)) {
    expect(choice.feedback?.trim()).toBeTruthy();
  }
});
