import { beforeEach, describe, expect, test } from "vitest";
import { createCreateSubmission } from "./create-submission";
import { createOpenSubmission } from "./open-submission";
import type { RecommendationsRepository, SavedSubmission } from "./repository";
import { createRunSubmission } from "./run-submission";

const MODEL = "model-a";
const ANA = "user-ana";
const RUI = "user-rui";

/** An author by name, or with what their author score depends on. */
type CorpusAuthor = string | { name: string; educationTitles?: string[]; publicationCount?: number };
type CorpusArticle = { id: string; title: string; match: number; model?: string; authors: CorpusAuthor[] };

const nameOf = (author: CorpusAuthor) => (typeof author === "string" ? author : author.name);

let articles: CorpusArticle[];
let embedded: string[];
let embeddingFails: boolean;
let saved: Map<string, SavedSubmission & { userId: string }>;

const corpus = {
  rankArticles: async (_embedding: number[], model: string) =>
    articles.filter((article) => (article.model ?? MODEL) === model).sort((a, b) => b.match - a.match),
  findAuthorsById: async (ids: string[]) => ids.map((id) => ({ id, name: id })),
  findCoAuthorIds: async (ids: string[]) =>
    articles.map(({ authors }) => authors.map(nameOf)).filter((authors) => authors.some((name) => ids.includes(name))).flat(),
  describeArticles: async (ids: string[]) =>
    articles
      .filter(({ id }) => ids.includes(id))
      .map(({ id, title, authors }) => ({
        id,
        title,
        authors: authors.map((author, position) => ({
          position,
          publicationCount: null,
          educationTitles: [],
          ...(typeof author === "string" ? { id: author, name: author } : { id: author.name, ...author }),
          institutions: [
            { name: "Unplaced", countryCode: null, city: null, latitude: null, longitude: null },
            { name: "UFRJ", countryCode: "BR", city: "Rio", latitude: -22.9, longitude: -43.2 },
          ],
        })),
      })),
};

const embeddings = {
  model: MODEL,
  embedQuery: async (text: string) => {
    if (embeddingFails) throw new Error("OpenRouter is down");
    embedded.push(text);
    return [1, 0];
  },
};

const repository: Omit<RecommendationsRepository, "list"> = {
  create: async (submission) => {
    const id = `S${saved.size + 1}`;
    saved.set(id, { ...submission, id });
    return id;
  },
  find: async (userId, id) => {
    const submission = saved.get(id);
    return submission?.userId === userId ? submission : undefined;
  },
  replaceShortlist: async (id, changes) => {
    saved.set(id, { ...saved.get(id)!, ...changes });
  },
};

const createSubmission = createCreateSubmission({ repository, corpus, embeddings });
const openSubmission = createOpenSubmission({ repository, corpus });
const runSubmission = createRunSubmission({ repository, corpus, embeddings });

const draft = {
  title: "Biogas from cassava",
  abstract: "We ferment cassava.",
  keywords: ["biogas", "cassava"],
  authorIds: [] as string[],
  options: { articles: 10, reviewersPerArticle: 1 },
};

/** The reviewers Ana gets for a submission. */
async function reviewersFor(options = draft.options, authorIds = draft.authorIds) {
  const id = await createSubmission(ANA, { ...draft, options, authorIds });
  return (await openSubmission(ANA, id))!.reviewers;
}
const names = (reviewers: { name: string }[]) => reviewers.map(({ name }) => name);

beforeEach(() => {
  articles = [];
  embedded = [];
  embeddingFails = false;
  embeddings.model = MODEL;
  saved = new Map();
});

describe("getting a shortlist", () => {
  test("recommends authors of the closest articles, closest first", async () => {
    articles = [
      { id: "W1", title: "Far", match: 0.3, authors: ["Far author"] },
      { id: "W2", title: "Near", match: 0.7, authors: ["Near author"] },
    ];

    expect(await reviewersFor()).toEqual([
      {
        id: "Near author",
        name: "Near author",
        institution: { name: "UFRJ", countryCode: "BR", city: "Rio", latitude: -22.9, longitude: -43.2 },
        education: null,
        match: { percentage: 70, label: "strong" },
      },
      expect.objectContaining({ name: "Far author", match: { percentage: 30, label: "very_weak" } }),
    ]);
  });

  test("stays within both limits", async () => {
    articles = [1, 2, 3, 4].map((n) => ({
      id: `W${n}`,
      title: `Article ${n}`,
      match: 1 - n / 10,
      authors: [`${n}a`, `${n}b`, `${n}c`],
    }));

    expect(names(await reviewersFor({ articles: 3, reviewersPerArticle: 2 }))).toEqual(["1a", "1b", "2a", "2b", "3a", "3b"]);
  });

  test("recommends nobody twice, and takes the next author instead", async () => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: ["Ana"] },
      { id: "W2", title: "Two", match: 0.8, authors: ["Ana", "Rui"] },
      { id: "W3", title: "Three", match: 0.7, authors: ["Ana"] },
    ];

    expect(names(await reviewersFor())).toEqual(["Ana", "Rui"]);
  });

  test("gives one place to an article the corpus has twice", async () => {
    articles = [
      { id: "W1", title: "Xanthan Gum", match: 0.9, authors: ["A"] },
      { id: "W2", title: "Xanthan gum", match: 0.89, authors: ["B"] },
      { id: "W3", title: "Two", match: 0.8, authors: ["C"] },
      { id: "W4", title: "Three", match: 0.7, authors: ["D"] },
    ];

    expect(names(await reviewersFor({ articles: 3, reviewersPerArticle: 1 }))).toEqual(["A", "C", "D"]);
  });

  test("ignores articles embedded with another model", async () => {
    articles = [{ id: "W1", title: "One", match: 0.9, model: "model-b", authors: ["Ana"] }];

    expect(await reviewersFor()).toEqual([]);
  });

  test.each([
    [0.65, 65, "strong"],
    [0.645, 65, "strong"],
    [0.644, 64, "moderate"],
    [0.495, 50, "moderate"],
    [0.494, 49, "weak"],
    [0.345, 35, "weak"],
    [0.344, 34, "very_weak"],
  ])("labels a match of %f from the %i%% the user sees", async (match, percentage, label) => {
    articles = [{ id: "W1", title: "One", match, authors: ["Ana"] }];

    expect((await reviewersFor())[0].match).toEqual({ percentage, label });
  });

  test("embeds the submission in the format of the corpus", async () => {
    await reviewersFor();

    expect(embedded).toEqual(["Biogas from cassava\n\nWe ferment cassava.\n\nbiogas, cassava"]);
  });

  test("saves nothing when the embedding fails", async () => {
    embeddingFails = true;

    await expect(createSubmission(ANA, draft)).rejects.toThrow("embedding");
    expect(saved.size).toBe(0);
  });
});

describe("choosing among an article's authors", () => {
  /** Who is recommended, best author score first. */
  async function chosenFrom(authors: CorpusAuthor[], reviewersPerArticle = 1) {
    articles = [{ id: "W1", title: "One", match: 0.7, authors }];
    return names(await reviewersFor({ articles: 10, reviewersPerArticle }));
  }

  test("prefers the first author when the others have little more", async () => {
    expect(
      await chosenFrom([
        { name: "First", publicationCount: 10 },
        { name: "Second", publicationCount: 12, educationTitles: ["Mestre"] },
      ]),
    ).toEqual(["First"]);
  });

  test("prefers a later author with a fuller record", async () => {
    expect(await chosenFrom(["First", { name: "Second", publicationCount: 12, educationTitles: ["PhD"] }])).toEqual(["Second"]);
  });

  test("gives an equal score to the earlier author", async () => {
    // The second author and the tenth both score 25.
    const others = ["3", "4", "5", "6", "7", "8", "9"];
    const authors = ["First", "Second", ...others, { name: "Tenth", publicationCount: 12 }];

    expect(await chosenFrom(authors, 3)).toEqual(["First", "Second", "Tenth"]);
  });

  test("can recommend an author nothing is known about", async () => {
    expect(await chosenFrom(["Only"])).toEqual(["Only"]);
  });

  test.each([
    ["doctorate", ["PhD", "Ph. D. in Chemistry", "P.hD", "Doutorado", "Doutora em Ciências", "D.Sc.", "Dr.", "Pós-Doutorado", "Postdoctoral fellow"]],
    ["masters", ["Mestre", "Mestrado em Química", "M.Sc.", "Master's degree", "MS"]],
    ["other", ["Bacharel", "Chemical Engineer", "PhD student", "Doutorando", "Mestranda", "MBA"]],
    [null, [" "]],
  ])("reads the degree %s from what people recorded", async (education, titles) => {
    articles = titles.map((title, n) => ({
      id: title,
      title,
      match: 0.9 - n / 100,
      authors: [{ name: title, educationTitles: [title] }],
    }));

    const reviewers = await reviewersFor();

    expect(reviewers.map((reviewer) => [reviewer.name, reviewer.education])).toEqual(titles.map((title) => [title, education]));
  });

  test("counts the highest degree", async () => {
    articles = [{ id: "W1", title: "One", match: 0.7, authors: [{ name: "Ana", educationTitles: ["Bacharel", "PhD", "Mestre"] }] }];

    expect((await reviewersFor())[0].education).toBe("doctorate");
  });

  test("takes the next best author when the best is already on the shortlist", async () => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: ["Ana"] },
      { id: "W2", title: "Two", match: 0.8, authors: ["Ana", "Second", { name: "Third", educationTitles: ["PhD"] }] },
    ];

    expect(names(await reviewersFor())).toEqual(["Ana", "Third"]);
  });
});

describe("submission authors", () => {
  beforeEach(() => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: ["Author", "Colleague"] },
      { id: "W2", title: "Two", match: 0.8, authors: ["Co-author", "Stranger"] },
      { id: "W3", title: "Three", match: 0.1, authors: ["Author", "Co-author"] },
    ];
  });

  test("are left out with their co-authors, and the next best author takes the place", async () => {
    expect(names(await reviewersFor(draft.options, ["Author"]))).toEqual(["Stranger"]);
  });

  test("are optional", async () => {
    expect(names(await reviewersFor())).toEqual(["Author", "Co-author"]);
  });

  test("are saved with the submission", async () => {
    const id = await createSubmission(ANA, { ...draft, authorIds: ["Author"] });

    expect((await openSubmission(ANA, id))!.authors).toEqual(["Author"]);
  });
});

describe("opening a submission", () => {
  test("shows the saved shortlist, even when the corpus has changed", async () => {
    articles = [{ id: "W1", title: "One", match: 0.7, authors: ["Ana"] }];
    const id = await createSubmission(ANA, draft);
    articles.push({ id: "W2", title: "Closer", match: 0.9, authors: ["Rui"] });

    const opened = await openSubmission(ANA, id);

    const { title, abstract, keywords, options } = draft;
    expect(opened).toMatchObject({ id, title, abstract, keywords, options });
    expect(names(opened!.reviewers)).toEqual(["Ana"]);
  });

  test("finds nothing for someone else", async () => {
    const id = await createSubmission(ANA, draft);

    expect(await openSubmission(RUI, id)).toBeUndefined();
  });
});

describe("running a submission again", () => {
  const options = { articles: 3, reviewersPerArticle: 2 };
  let id: string;

  beforeEach(async () => {
    articles = [{ id: "W1", title: "One", match: 0.7, authors: ["First", "Second"] }];
    id = await createSubmission(ANA, { ...draft, authorIds: ["Author"] });
    embedded = [];
  });

  test("replaces the shortlist and the options, from the current corpus", async () => {
    articles.push({ id: "W2", title: "Closer", match: 0.9, authors: ["New"] });

    const run = await runSubmission(ANA, id, options);

    expect(run!.options).toEqual(options);
    expect(names(run!.reviewers)).toEqual(["New", "First", "Second"]);
    expect(await openSubmission(ANA, id)).toEqual(run);
  });

  test("still leaves out the submission authors", async () => {
    articles.push({ id: "W2", title: "Theirs", match: 0.9, authors: ["Author"] });

    expect(names((await runSubmission(ANA, id, options))!.reviewers)).toEqual(["First", "Second"]);
  });

  test("reuses the saved embedding", async () => {
    await runSubmission(ANA, id, options);

    expect(embedded).toEqual([]);
  });

  test("embeds the submission again when the model has changed", async () => {
    embeddings.model = "model-b";
    articles = [{ id: "W1", title: "One", match: 0.7, model: "model-b", authors: ["Reembedded"] }];

    expect(names((await runSubmission(ANA, id, options))!.reviewers)).toEqual(["Reembedded"]);
    await runSubmission(ANA, id, options);
    expect(embedded).toHaveLength(1);
  });

  test("keeps the previous shortlist when it fails", async () => {
    const before = await openSubmission(ANA, id);
    embeddings.model = "model-b";
    embeddingFails = true;

    await expect(runSubmission(ANA, id, options)).rejects.toThrow("embedding");
    expect(await openSubmission(ANA, id)).toEqual(before);
  });

  test("does nothing to someone else's submission", async () => {
    const before = await openSubmission(ANA, id);

    expect(await runSubmission(RUI, id, options)).toBeUndefined();
    expect(await openSubmission(ANA, id)).toEqual(before);
  });
});
