import { describe, expect, it } from "vitest";
import { splitEmphasis } from "./emphasis";

describe("splitEmphasis", () => {
  it("leaves plain text alone", () => {
    expect(splitEmphasis("No markup here [W1].")).toEqual([{ text: "No markup here [W1]." }]);
  });

  it("turns **bold** into a strong span", () => {
    expect(splitEmphasis("A **key** finding")).toEqual([
      { text: "A " },
      { text: "key", strong: true },
      { text: " finding" },
    ]);
  });

  it("accepts the spaces the model leaves inside the asterisks", () => {
    expect(splitEmphasis("** example**")).toEqual([{ text: "example", strong: true }]);
  });

  it("keeps citations inside bold text", () => {
    expect(splitEmphasis("**Transformers win [W1, W2]**")).toEqual([
      { text: "Transformers win [W1, W2]", strong: true },
    ]);
  });

  it("turns *italic* into an em span, also inside bold", () => {
    expect(splitEmphasis("*one* and **two *three* four**")).toEqual([
      { text: "one", em: true },
      { text: " and " },
      { text: "two ", strong: true },
      { text: "three", strong: true, em: true },
      { text: " four", strong: true },
    ]);
  });

  it("leaves arithmetic and unclosed markers as written", () => {
    expect(splitEmphasis("2 * 3 * 4 and **still streaming")).toEqual([{ text: "2 * 3 * 4 and **still streaming" }]);
  });
});
