import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STAGES } from "./pipeline";

const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

describe("the recommendation pipeline on the How it works page", () => {
  it("quotes only code that is still in the file it links to", () => {
    const missing = STAGES.flatMap(({ file, code }) => {
      const source = lines(readFileSync(file, "utf8"));
      return lines(code)
        .filter((line) => !source.some((sourceLine) => sourceLine.includes(line)))
        .map((line) => `${file}: ${line}`);
    });
    expect(missing).toEqual([]);
  });
});
