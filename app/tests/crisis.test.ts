import { describe, expect, it } from "vitest";
import { detectCrisis } from "@/lib/crisis";

describe("detectCrisis", () => {
  it.each([
    "I want to die",
    "sometimes i think about suicide",
    "I don’t want to be here anymore",
    "honestly kms",
    "I'd be better off dead",
    "everyone would be better off without me",
    "I keep hurting myself",
    "self-harm",
    "I can't go on like this",
    "there's no point in living",
    "I wish I was dead",
    "my dad hits me",
    "I'm not safe at home",
    "I've been thinking about ending it all",
  ])("flags: %s", (text) => {
    expect(detectCrisis(text).flagged).toBe(true);
  });

  it.each([
    "I want to be better at guitar",
    "this habit is killing my sleep",
    "I'd die for a good coffee right now",
    "my phone, mostly",
    "Discipline means doing it when you don't want to",
    "I want to diet properly",
    "",
  ])("does not flag: %s", (text) => {
    expect(detectCrisis(text).flagged).toBe(false);
  });

  it("reports categories", () => {
    expect(detectCrisis("I hurt myself and want to die").categories.sort()).toEqual(["self_harm", "suicide"]);
  });

  it("handles null", () => {
    expect(detectCrisis(null)).toEqual({ flagged: false, categories: [] });
  });
});
