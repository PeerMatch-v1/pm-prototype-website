import { describe, expect, test } from "vitest";
import { isOutOfCredits } from "./ai-errors";

const withStatus = (fields: object) => Object.assign(new Error("Refused"), fields);

describe("out of credits", () => {
  test("is a 402 from the OpenAI client, used for embeddings", () => {
    expect(isOutOfCredits(withStatus({ status: 402 }))).toBe(true);
  });

  test("is a 402 from @langchain/openrouter, used for chat", () => {
    expect(isOutOfCredits(withStatus({ statusCode: 402 }))).toBe(true);
  });

  test("is found in an error's causes", () => {
    const wrapped = new Error("The search failed", { cause: new Error("Again", { cause: withStatus({ status: 402 }) }) });

    expect(isOutOfCredits(wrapped)).toBe(true);
  });

  test("isn't a rate limit, another status, or an error without one", () => {
    expect(isOutOfCredits(withStatus({ statusCode: 429 }))).toBe(false);
    expect(isOutOfCredits(withStatus({ status: 500 }))).toBe(false);
    expect(isOutOfCredits(new Error("Timed out"))).toBe(false);
    expect(isOutOfCredits(undefined)).toBe(false);
  });
});
