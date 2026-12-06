import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DECISIONS } from "./decisions";

const ADRS = readdirSync("docs/adr").filter((name) => /^\d{4}-.+\.md$/.test(name));

describe("the decisions on the How it works page", () => {
  it("include every ADR in docs/adr/", () => {
    const shown = DECISIONS.map(({ file }) => file);
    expect(ADRS.map((name) => `docs/adr/${name}`).filter((file) => !shown.includes(file))).toEqual([]);
  });

  it("point to files that exist", () => {
    expect(DECISIONS.filter(({ file }) => !existsSync(file))).toEqual([]);
  });

  it("number each ADR like its file", () => {
    for (const { number, file } of DECISIONS) expect(file).toContain(`/${number}-`);
  });

  it("build only on ADRs that are on the page", () => {
    const numbers = DECISIONS.map(({ number }) => number);
    expect(DECISIONS.flatMap(({ buildsOn }) => buildsOn).filter((number) => !numbers.includes(number))).toEqual([]);
  });
});
