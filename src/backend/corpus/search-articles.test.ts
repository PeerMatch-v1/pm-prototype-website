import { beforeEach, describe, expect, test } from "vitest";
import { createSearchArticles, type SearchFilters } from "./search-articles";

type Ranked = { id: string; title: string; match: number; publicationYear: number; citedByCount: number; field: string | null };

let ranked: Ranked[];

const article = (id: string, changes: Partial<Ranked> = {}): Ranked => ({
  id,
  title: `Article ${id}`,
  match: 0.5,
  publicationYear: 2020,
  citedByCount: 10,
  field: "Energy",
  ...changes,
});

const { searchArticles } = createSearchArticles({
  rankArticlesForSearch: async () => ranked,
  findArticleSummaries: async (ids: string[]) =>
    ranked
      .filter(({ id }) => ids.includes(id))
      .map(({ id, title, publicationYear, citedByCount, field }) => ({
        id,
        title,
        publicationYear,
        citedByCount,
        field,
        abstract: `About ${title}.`,
      })),
  findAuthorsOf: async (ids: string[]) =>
    ids.flatMap((articleId) => [
      { articleId, id: `${articleId}-b`, name: "Rui Costa", position: 1, publicationCount: null, educationTitles: [] },
      { articleId, id: `${articleId}-a`, name: "Ana Lima", position: 0, publicationCount: null, educationTitles: [] },
    ]),
});

const ANY: SearchFilters = { articles: 5, fields: [], minCitedBy: null, yearFrom: null, yearTo: null };

const idsFound = async (filters: Partial<SearchFilters>) =>
  (await searchArticles([], "model", { ...ANY, ...filters })).map(({ id }) => id);

beforeEach(() => {
  ranked = [];
});

test("gives the closest articles in order, with their details", async () => {
  ranked = [article("W1", { match: 0.8 }), article("W2", { match: 0.6, field: null })];

  expect(await searchArticles([], "model", ANY)).toEqual([
    {
      id: "W1",
      title: "Article W1",
      abstract: "About Article W1.",
      publicationYear: 2020,
      citedByCount: 10,
      field: "Energy",
      authors: ["Ana Lima", "Rui Costa"],
      match: 0.8,
    },
    expect.objectContaining({ id: "W2", field: null, match: 0.6 }),
  ]);
});

test("gives the requested number of articles", async () => {
  ranked = ["W1", "W2", "W3", "W4"].map((id) => article(id));

  expect(await idsFound({ articles: 3 })).toEqual(["W1", "W2", "W3"]);
});

test("keeps only the closest copy of an article the corpus has twice, and still fills the number", async () => {
  ranked = [article("W1", { title: "Same" }), article("W2", { title: " same " }), article("W3")];

  expect(await idsFound({ articles: 2 })).toEqual(["W1", "W3"]);
});

describe("filters", () => {
  test("by field", async () => {
    ranked = [article("W1", { field: "Chemistry" }), article("W2", { field: "Energy" }), article("W3", { field: null })];

    expect(await idsFound({ fields: ["Energy", "Engineering"] })).toEqual(["W2"]);
  });

  test("by a minimum cited-by count", async () => {
    ranked = [article("W1", { citedByCount: 4 }), article("W2", { citedByCount: 5 })];

    expect(await idsFound({ minCitedBy: 5 })).toEqual(["W2"]);
  });

  test("by a publication year range, both years included", async () => {
    ranked = [2009, 2010, 2015, 2020, 2021].map((year) => article(`W${year}`, { publicationYear: year }));

    expect(await idsFound({ yearFrom: 2010, yearTo: 2020 })).toEqual(["W2010", "W2015", "W2020"]);
    expect(await idsFound({ yearFrom: 2020 })).toEqual(["W2020", "W2021"]);
    expect(await idsFound({ yearTo: 2010 })).toEqual(["W2009", "W2010"]);
  });

  test("before taking the requested number", async () => {
    ranked = [article("W1", { citedByCount: 0 }), article("W2"), article("W3")];

    expect(await idsFound({ articles: 2, minCitedBy: 1 })).toEqual(["W2", "W3"]);
  });
});
