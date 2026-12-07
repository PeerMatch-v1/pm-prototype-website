import { beforeEach, describe, expect, test } from "vitest";
import { createCreateSubmission, DailySubmissionLimitReached } from "./create-submission";
import { EmbeddingFailed } from "./embed";
import { createOpenSubmission } from "./open-submission";
import type { RecommendationsRepository, SavedSubmission } from "./repository";
import { createRunSubmission } from "./run-submission";
import type { Options } from "./shortlist";

const MODEL = "model-a";
const ANA = "user-ana";
const RUI = "user-rui";

type Institution = { name: string; countryCode: string | null; city: string | null; latitude: number | null; longitude: number | null };
const UNPLACED: Institution = { name: "Unplaced", countryCode: null, city: null, latitude: null, longitude: null };
const UFRJ: Institution = { name: "UFRJ", countryCode: "BR", city: "Rio", latitude: -22.9, longitude: -43.2 };
const USP: Institution = { name: "USP", countryCode: "BR", city: "São Paulo", latitude: -23.55, longitude: -46.63 };

/** An author by name, or with what their author score and location depend on. */
type CorpusAuthor = string | { name: string; educationTitles?: string[]; publicationCount?: number; institutions?: Institution[] };
type CorpusArticle = { id: string; title: string; match: number; model?: string; abstract?: string; authors: CorpusAuthor[] };
/** The share of articles that use a term, and how many of those have it in their keywords. */
type TermUse = { term: string; usage: number; keywordShare: number };

const nameOf = (author: CorpusAuthor) => (typeof author === "string" ? author : author.name);

let articles: CorpusArticle[];
let termUses: TermUse[];
let embedded: string[];
let embeddingFails: boolean;
/** What the embeddings throw when they fail. */
let embeddingError: Error;
let saved: Map<string, SavedSubmission & { userId: string }>;
/** Submissions counted per user and UTC day, as `userId day`. */
let submissionCounts: Map<string, number>;
let now: Date;

const corpus = {
  rankArticles: async (_embedding: number[], model: string) =>
    articles.filter((article) => (article.model ?? MODEL) === model).sort((a, b) => b.match - a.match),
  findAuthorsById: async (ids: string[]) => ids.toSorted().map((id) => ({ id, name: id })),
  findCoAuthorIds: async (ids: string[]) =>
    articles.map(({ authors }) => authors.map(nameOf)).filter((authors) => authors.some((name) => ids.includes(name))).flat(),
  measureTerms: async (terms: string[]) => termUses.filter(({ term }) => terms.includes(term)),
  describeArticles: async (ids: string[]) =>
    articles
      .filter(({ id }) => ids.includes(id))
      .map(({ id, title, abstract, authors }) => ({
        id,
        title,
        abstract: abstract ?? null,
        publicationYear: 2020,
        authors: authors.map((author, position) => ({
          position,
          publicationCount: null,
          educationTitles: [],
          institutions: [UNPLACED, UFRJ],
          ...(typeof author === "string" ? { id: author, name: author } : { id: author.name, ...author }),
        })),
      })),
};

const embeddings = {
  model: MODEL,
  embedQuery: async (text: string) => {
    if (embeddingFails) throw embeddingError;
    embedded.push(text);
    return new Array<number>(1536).fill(0);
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
  // Synchronous, like the single statement it stands for: parallel calls can't both take the last slot.
  reserveSubmission: async (userId, day, limit) => {
    const key = `${userId} ${day}`;
    const count = submissionCounts.get(key) ?? 0;
    if (count >= limit) return false;
    submissionCounts.set(key, count + 1);
    return true;
  },
  refundSubmission: async (userId, day) => {
    const key = `${userId} ${day}`;
    submissionCounts.set(key, Math.max(0, (submissionCounts.get(key) ?? 0) - 1));
  },
};

const createSubmission = createCreateSubmission({ repository, corpus, embeddings, clock: () => now });
const openSubmission = createOpenSubmission({ repository, corpus });
const runSubmission = createRunSubmission({ repository, corpus, embeddings });

const draft = {
  title: "Biogas from cassava",
  abstract: "We ferment cassava.",
  keywords: ["biogas", "cassava"],
  authorIds: [] as string[],
  options: { articles: 10, reviewersPerArticle: 1 } as Options,
};

/** The reviewers Ana gets for a submission. */
async function reviewersFor(options = draft.options, authorIds = draft.authorIds) {
  const id = await createSubmission(ANA, { ...draft, options, authorIds });
  return (await openSubmission(ANA, id))!.reviewers;
}
const names = (reviewers: { name: string }[]) => reviewers.map(({ name }) => name);

beforeEach(() => {
  articles = [];
  termUses = [];
  embedded = [];
  embeddingFails = false;
  embeddingError = new Error("OpenRouter is down");
  embeddings.model = MODEL;
  saved = new Map();
  submissionCounts = new Map();
  now = new Date("2026-12-06T10:00:00Z");
});

describe("getting a shortlist", () => {
  test("recommends authors of the closest articles, closest first", async () => {
    articles = [
      { id: "W1", title: "Far", match: 0.3, authors: ["Far author"] },
      { id: "W2", title: "Near", match: 0.7, authors: ["Near author"] },
    ];

    expect(await reviewersFor()).toEqual([
      {
        articleId: "W2",
        otherArticles: [],
        id: "Near author",
        name: "Near author",
        institution: UFRJ,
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

  test("tells when OpenRouter is out of credits", async () => {
    embeddingFails = true;
    // The OpenAI client, which the embeddings use, sets the HTTP status as `status`.
    embeddingError = Object.assign(new Error("Insufficient credits"), { status: 402 });

    await expect(createSubmission(ANA, draft)).rejects.toMatchObject({ outOfCredits: true });
    expect(saved.size).toBe(0);
  });

  test("doesn't take another failure for a lack of credits", async () => {
    embeddingFails = true;
    embeddingError = Object.assign(new Error("Too many requests"), { status: 429 });

    await expect(createSubmission(ANA, draft)).rejects.toMatchObject({ outOfCredits: false });
  });
});

describe("the daily submission limit", () => {
  async function submit(count: number, userId = ANA) {
    for (let n = 0; n < count; n++) await createSubmission(userId, draft);
  }

  test("refuses the 21st submission of a UTC day before embedding it", async () => {
    await submit(20);
    embedded = [];

    await expect(createSubmission(ANA, draft)).rejects.toBeInstanceOf(DailySubmissionLimitReached);
    expect(embedded).toEqual([]);
    expect(saved.size).toBe(20);
  });

  test("is counted for each user", async () => {
    await submit(20);

    await expect(createSubmission(RUI, draft)).resolves.toEqual(expect.any(String));
  });

  test("lets only the submissions left through when they are sent at once", async () => {
    await submit(19);

    const results = await Promise.allSettled([createSubmission(ANA, draft), createSubmission(ANA, draft)]);

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(saved.size).toBe(20);
  });

  test("doesn't count a submission whose embedding failed", async () => {
    await submit(19);
    embeddingFails = true;
    await expect(createSubmission(ANA, draft)).rejects.toBeInstanceOf(EmbeddingFailed);

    embeddingFails = false;

    await expect(createSubmission(ANA, draft)).resolves.toEqual(expect.any(String));
  });

  test("starts again on the next UTC day", async () => {
    now = new Date("2026-12-06T23:30:00Z");
    await submit(20);

    now = new Date("2026-12-07T00:30:00Z");

    await expect(createSubmission(ANA, draft)).resolves.toEqual(expect.any(String));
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
  ])("reads the education level %s from what people recorded", async (education, titles) => {
    articles = titles.map((title, n) => ({
      id: title,
      title,
      match: 0.9 - n / 100,
      authors: [{ name: title, educationTitles: [title] }],
    }));

    const reviewers = await reviewersFor();

    expect(reviewers.map((reviewer) => [reviewer.name, reviewer.education])).toEqual(titles.map((title) => [title, education]));
  });

  test("counts the highest education level", async () => {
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

describe("a range", () => {
  // About 360 km from UFRJ.
  const nearUsp = (kilometers: number): Options => ({
    articles: 3,
    reviewersPerArticle: 1,
    range: { latitude: -23.55, longitude: -46.63, kilometers },
  });

  test("leaves out reviewers farther away, and takes the next best author", async () => {
    articles = [{ id: "W1", title: "One", match: 0.9, authors: ["In Rio", { name: "In São Paulo", institutions: [USP] }] }];

    expect(names(await reviewersFor(nearUsp(350)))).toEqual(["In São Paulo"]);
    expect(names(await reviewersFor(nearUsp(370)))).toEqual(["In Rio"]);
  });

  test("goes on to farther matches until enough articles have someone in range", async () => {
    const far = [1, 2, 3, 4].map((n) => ({ id: `F${n}`, title: `Far ${n}`, match: 0.9, authors: [`Far ${n}`] }));
    const near = [1, 2, 3, 4].map((n) => ({
      id: `N${n}`,
      title: `Near ${n}`,
      match: 0.8 - n / 10,
      authors: [{ name: `Near ${n}`, institutions: [USP] }],
    }));
    articles = [...far, ...near];

    expect(names(await reviewersFor(nearUsp(100)))).toEqual(["Near 1", "Near 2", "Near 3"]);
  });

  test("leaves out reviewers without a known location", async () => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: [{ name: "Unplaced", institutions: [UNPLACED] }] },
      { id: "W2", title: "Two", match: 0.8, authors: [{ name: "Nowhere", institutions: [] }] },
    ];

    expect(await reviewersFor(nearUsp(5000))).toEqual([]);
  });

  test("is saved, and points out the authors it left out", async () => {
    articles = [{ id: "W1", title: "One", match: 0.9, authors: ["In Rio", { name: "In São Paulo", institutions: [USP] }] }];
    const options = nearUsp(100);

    const opened = await openSubmission(ANA, await createSubmission(ANA, { ...draft, options }));

    expect(opened!.options).toEqual(options);
    expect(opened!.articles[0].authors.map(({ name, isOutOfRange }) => [name, isOutOfRange])).toEqual([
      ["In Rio", true],
      ["In São Paulo", false],
    ]);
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

  test("are saved with the submission, in the order they were picked", async () => {
    const id = await createSubmission(ANA, { ...draft, authorIds: ["Stranger", "Author"] });

    expect((await openSubmission(ANA, id))!.authors).toEqual(["Stranger", "Author"]);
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

describe("explaining a shortlist", () => {
  /** A new submission, opened. */
  async function open(changes: Partial<typeof draft> = {}) {
    const id = await createSubmission(ANA, { ...draft, ...changes });
    return (await openSubmission(ANA, id))!;
  }

  test("gives the place of each reviewer's article among the closest, without copies", async () => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: ["Ana"] },
      { id: "W2", title: "one", match: 0.89, authors: ["Ana"] },
      { id: "W3", title: "Two", match: 0.8, authors: ["Rui"] },
    ];

    const { articles: explained } = await open();

    expect(explained.map(({ id, place }) => [id, place])).toEqual([
      ["W1", 1],
      ["W3", 2],
    ]);
  });

  test("counts how many articles have each match", async () => {
    articles = [0.9, 0.101, 0.099].map((match, n) => ({ id: `W${n}`, title: `Article ${n}`, match, authors: ["Ana"] }));

    const { matchCounts } = await open();

    expect(matchCounts).toHaveLength(101);
    expect([matchCounts[90], matchCounts[10], matchCounts[50]]).toEqual([1, 2, 0]);
  });

  test("has no places to give when the corpus was embedded again with another model", async () => {
    articles = [{ id: "W1", title: "One", match: 0.9, authors: ["Ana"] }];
    const id = await createSubmission(ANA, draft);
    articles[0].model = "model-b";

    const opened = await openSubmission(ANA, id);

    expect(opened!.articles[0].place).toBeNull();
    expect(names(opened!.reviewers)).toEqual(["Ana"]);
  });

  test("finds the distinctive terms both texts use, rarest first", async () => {
    articles = [{ id: "W1", title: "Enzymes", match: 0.9, abstract: "The lipase of a biogas study, with gases and benefit.", authors: ["Ana"] }];
    termUses = [
      { term: "gases", usage: 0.05, keywordShare: 0.5 },
      { term: "gase", usage: 0.05, keywordShare: 0.5 },
      { term: "enzyme", usage: 0.12, keywordShare: 0.25 },
      { term: "lipase", usage: 0.01, keywordShare: 0.9 },
      { term: "study", usage: 0.13, keywordShare: 0.9 },
      { term: "benefit", usage: 0.02, keywordShare: 0.24 },
      { term: "cassava", usage: 0.01, keywordShare: 0.9 },
    ];

    const { articles: explained } = await open({
      title: "An enzyme study",
      abstract: "Lipase from cassava, gases, and their benefit.",
    });

    expect(explained[0].sharedTerms).toEqual(["lipase", "gases", "enzyme"]);
  });

  test("gives at most 6 shared terms", async () => {
    const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta"];
    articles = [{ id: "W1", title: words.join(" "), match: 0.9, authors: ["Ana"] }];
    termUses = words.map((term, n) => ({ term, usage: n / 100, keywordShare: 1 }));

    expect((await open({ title: words.join(" ") })).articles[0].sharedTerms).toEqual(words.slice(0, 6));
  });

  test("compares the authors of the article, in their published order", async () => {
    articles = [{ id: "W1", title: "One", match: 0.9, authors: ["First", { name: "Second", publicationCount: 12, educationTitles: ["PhD"] }] }];

    expect((await open()).articles[0].authors).toEqual([
      { id: "First", name: "First", place: 1, education: null, publicationCount: null, score: 50, hasConflict: false, isOutOfRange: false },
      { id: "Second", name: "Second", place: 2, education: "doctorate", publicationCount: 12, score: 75, hasConflict: false, isOutOfRange: false },
    ]);
  });

  test("points out the authors left out for a conflict", async () => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: ["Co-author", "Stranger"] },
      { id: "W2", title: "Two", match: 0.1, authors: ["Author", "Co-author"] },
    ];

    const { articles: explained } = await open({ authorIds: ["Author"] });

    expect(explained[0].authors.map(({ name, hasConflict }) => [name, hasConflict])).toEqual([
      ["Co-author", true],
      ["Stranger", false],
    ]);
  });

  test("gives the reviewer's other close articles, closest first", async () => {
    articles = [
      { id: "W1", title: "One", match: 0.9, authors: ["Ana"] },
      { id: "W2", title: "one", match: 0.89, authors: ["Ana"] },
      { id: "W3", title: "Two", match: 0.8, authors: ["Rui", "Ana"] },
      { id: "W4", title: "Three", match: 0.5, authors: ["Ana"] },
    ];

    const { reviewers } = await open();

    expect(reviewers[0].otherArticles).toEqual([
      { id: "W3", title: "Two", publicationYear: 2020, match: { percentage: 80, label: "strong" } },
      { id: "W4", title: "Three", publicationYear: 2020, match: { percentage: 50, label: "moderate" } },
    ]);
    expect(reviewers[1].otherArticles).toEqual([]);
  });
});
