import { describe, expect, test } from "vitest";
import type { Article } from "@/contract/articles";
import { explore, NO_FILTERS, OLDER, type Filters } from "./explore";

function article(id: string, changes: Partial<Article>): Article {
  return {
    id,
    title: id,
    abstract: null,
    doi: null,
    publicationYear: 2020,
    citedByCount: 0,
    topic: null,
    field: null,
    authors: [],
    ...changes,
  };
}

const ana = { id: "A1", name: "Ana Lima", institutions: ["UFRJ"] };
const rui = { id: "A2", name: "Rui Costa", institutions: ["UFRJ", "USP"] };

// Most cited first, as the API returns them.
const ARTICLES = [
  article("fluids", { title: "Drilling fluids", topic: "Drilling", publicationYear: 2001, authors: [ana, rui] }),
  article("models", { title: "Reservoir models", topic: "Reservoirs", publicationYear: 2003, authors: [rui] }),
  article("bits", { title: "Drill bits", topic: "Drilling", publicationYear: 1985, authors: [ana] }),
];

const find = (filters: Partial<Filters>) =>
  explore(ARTICLES, { ...NO_FILTERS, ...filters }, "cited").found.map(({ id }) => id);

describe("the articles found", () => {
  test("are all of them without filters", () => {
    expect(find({})).toEqual(["fluids", "models", "bits"]);
  });

  test("have the text in the title or in an author's name, in any case", () => {
    expect(find({ query: "DRILL" })).toEqual(["fluids", "bits"]);
    expect(find({ query: "costa" })).toEqual(["fluids", "models"]);
  });

  test("match every filter at once", () => {
    expect(find({ topic: "Drilling", author: "Ana Lima", institution: "USP" })).toEqual(["fluids"]);
  });

  test("are from the chosen years, where the oldest share one", () => {
    expect(find({ years: [2001, 2002] })).toEqual(["fluids"]);
    expect(find({ years: [OLDER, OLDER] })).toEqual(["bits"]);
  });

  test("come in the order asked for", () => {
    expect(explore(ARTICLES, NO_FILTERS, "newest").found.map(({ id }) => id)).toEqual(["models", "fluids", "bits"]);
    expect(explore(ARTICLES, NO_FILTERS, "oldest").found.map(({ id }) => id)).toEqual(["bits", "fluids", "models"]);
  });
});

describe("the statistics", () => {
  test("count an article once for an institution several of its authors share", () => {
    expect(explore(ARTICLES, NO_FILTERS, "cited").institution).toEqual([
      { name: "UFRJ", count: 3 },
      { name: "USP", count: 2 },
    ]);
  });

  test("keep showing the alternatives to a chosen filter, and narrow the others", () => {
    const { topic, author } = explore(ARTICLES, { ...NO_FILTERS, topic: "Reservoirs" }, "cited");

    expect(topic).toEqual([
      { name: "Drilling", count: 2 },
      { name: "Reservoirs", count: 1 },
    ]);
    expect(author).toEqual([{ name: "Rui Costa", count: 1 }]);
  });

  test("have every year up to the last, with how many of its articles match", () => {
    expect(explore(ARTICLES, { ...NO_FILTERS, author: "Ana Lima" }, "cited").years).toEqual([
      { year: OLDER, total: 1, matching: 1 },
      { year: 2000, total: 0, matching: 0 },
      { year: 2001, total: 1, matching: 1 },
      { year: 2002, total: 0, matching: 0 },
      { year: 2003, total: 1, matching: 0 },
    ]);
  });
});
