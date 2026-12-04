import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { readRun } from "./read-run";

/** Two articles, the first by two authors, in the files a corpus run has. */
function sampleRun() {
  return {
    corpus: {
      articles: [
        {
          id: "W1",
          doi: "https://doi.org/10.1/one",
          title: "Drilling fluids",
          publication_year: 2019,
          type: "article",
          abstract: "About drilling fluids.",
          cited_by_count: 12,
          fwci: 1.5,
          citation_percentile: { value: 0.93, top_10_percent: true, top_1_percent: false },
        },
        {
          id: "W2",
          doi: null,
          title: "Reservoir models",
          publication_year: 2021,
          type: "article",
          abstract: null,
          cited_by_count: 0,
          fwci: null,
          citation_percentile: null,
        },
      ],
      keywords: [
        { article_id: "W1", keyword_id: "K1", name: "drilling" },
        { article_id: "W2", keyword_id: "K1", name: "drilling" },
      ],
      authors: [
        { id: "A1", name: "Ana Lima", orcid: null, works_count: 7 },
        { id: "A2", name: "Rui Costa", orcid: "https://orcid.org/0000", works_count: null },
      ],
      authorships: [
        { article_id: "W1", author_id: "A2" },
        { article_id: "W1", author_id: "A1" },
        { article_id: "W2", author_id: "A1" },
      ],
      institutions: [
        {
          id: "I1",
          name: "Universidade de São Paulo",
          ror: "https://ror.org/1",
          type: "education",
          country_code: "BR",
          city: "São Paulo",
          region: "São Paulo",
          latitude: -23.5,
          longitude: -46.6,
        },
      ],
      authorship_institutions: [{ article_id: "W1", author_id: "A2", institution_id: "I1" }],
      education: [
        { author_id: "A1", organization: "UFRJ", role_title: "PhD", start_year: 2001, end_year: null },
      ],
      topics: [
        {
          article_id: "W1",
          topic_id: "T1",
          name: "Drilling",
          score: 0.9,
          subfield: "Ocean Engineering",
          field: "Engineering",
          domain: "Physical Sciences",
          is_primary: true,
        },
      ],
    },
    embeddings: {
      model: "openai/text-embedding-3-small",
      embeddings: ["W1", "W2"].map((article_id) => ({
        article_id,
        embedding: Array.from({ length: 1536 }, () => 0.25),
      })),
    },
  };
}

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "corpus-run-"));
});
afterEach(() => rm(folder, { recursive: true }));

async function write(run: Partial<ReturnType<typeof sampleRun>>) {
  for (const [name, content] of Object.entries(run)) {
    await writeFile(join(folder, `${name}.json`), JSON.stringify(content));
  }
}

describe("a valid run", () => {
  test("gives each article with its embedding and the model that made it", async () => {
    await write(sampleRun());

    const { articles } = await readRun(folder);

    expect(articles).toHaveLength(2);
    expect(articles[0]).toMatchObject({
      id: "W1",
      title: "Drilling fluids",
      publicationYear: 2019,
      citedByCount: 12,
      citationPercentile: 0.93,
      isTop10Percent: true,
      isTop1Percent: false,
      embeddingModel: "openai/text-embedding-3-small",
    });
    expect(articles[0].embedding).toHaveLength(1536);
    expect(articles[1]).toMatchObject({ doi: null, abstract: null, citationPercentile: null });
  });

  test("keeps the authors of an article in their order", async () => {
    await write(sampleRun());

    const { authorships } = await readRun(folder);

    expect(authorships).toEqual([
      { articleId: "W1", authorId: "A2", position: 0 },
      { articleId: "W1", authorId: "A1", position: 1 },
      { articleId: "W2", authorId: "A1", position: 0 },
    ]);
  });

  test("counts an authorship the run repeats only once", async () => {
    const run = sampleRun();
    run.corpus.authorships.splice(1, 0, { article_id: "W1", author_id: "A2" });
    await write(run);

    const { authorships } = await readRun(folder);

    expect(authorships.filter((a) => a.articleId === "W1")).toEqual([
      { articleId: "W1", authorId: "A2", position: 0 },
      { articleId: "W1", authorId: "A1", position: 1 },
    ]);
  });

  test("gives everything linked to the articles and authors", async () => {
    const run = sampleRun();
    run.corpus.education.push(run.corpus.education[0]);
    await write(run);

    const corpus = await readRun(folder);

    expect(corpus.authors).toEqual([
      { id: "A1", name: "Ana Lima", orcid: null, publicationCount: 7 },
      { id: "A2", name: "Rui Costa", orcid: "https://orcid.org/0000", publicationCount: null },
    ]);
    expect(corpus.institutions).toMatchObject([{ id: "I1", countryCode: "BR", city: "São Paulo" }]);
    expect(corpus.authorshipInstitutions).toEqual([{ articleId: "W1", authorId: "A2", institutionId: "I1" }]);
    expect(corpus.education).toEqual([
      { authorId: "A1", organization: "UFRJ", roleTitle: "PhD", startYear: 2001, endYear: null },
    ]);
    expect(corpus.topics).toEqual([
      { id: "T1", name: "Drilling", subfield: "Ocean Engineering", field: "Engineering", domain: "Physical Sciences" },
    ]);
    expect(corpus.articleTopics).toEqual([{ articleId: "W1", topicId: "T1", score: 0.9, isPrimary: true }]);
    expect(corpus.keywords).toEqual([{ id: "K1", name: "drilling" }]);
    expect(corpus.articleKeywords).toEqual([
      { articleId: "W1", keywordId: "K1" },
      { articleId: "W2", keywordId: "K1" },
    ]);
  });
});

describe("an invalid run", () => {
  test("is reported when a file is missing", async () => {
    await write({ corpus: sampleRun().corpus });

    await expect(readRun(folder)).rejects.toThrow(/embeddings\.json.*not found/);
  });

  test("is reported when a value is wrong, with the file and the place", async () => {
    const run = sampleRun();
    run.corpus.articles[1].publication_year = "2021" as never;
    await write(run);

    await expect(readRun(folder)).rejects.toThrow(/corpus\.json[^]*articles\[1\]\.publication_year/);
  });

  test("is reported when a file is not JSON", async () => {
    await write(sampleRun());
    await writeFile(join(folder, "corpus.json"), "{");

    await expect(readRun(folder)).rejects.toThrow(/corpus\.json.*not valid JSON/);
  });

  test("is reported when an article has no embedding", async () => {
    const run = sampleRun();
    run.embeddings.embeddings.pop();
    await write(run);

    await expect(readRun(folder)).rejects.toThrow(/W2 has no embedding/);
  });

  test("is reported when an embedding has the wrong size", async () => {
    const run = sampleRun();
    run.embeddings.embeddings[0].embedding.pop();
    await write(run);

    await expect(readRun(folder)).rejects.toThrow(/embeddings\[0\]\.embedding/);
  });

  test("is reported when an entry refers to an author that is not in the run", async () => {
    const run = sampleRun();
    run.corpus.authorships.push({ article_id: "W2", author_id: "A9" });
    await write(run);

    await expect(readRun(folder)).rejects.toThrow(/authorships refer to A9/);
  });
});
