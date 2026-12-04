import type { Article } from "@/contract/articles";

/** What an article can be filtered by, besides its year and text. */
export type Group = "topic" | "author" | "institution";

export type Filters = {
  /** Part of a title or of an author's name. */
  query: string;
  topic: string;
  author: string;
  institution: string;
  /** The first and last year, both included. */
  years?: [number, number];
};

export const NO_FILTERS = { query: "", topic: "", author: "", institution: "" } satisfies Filters;

export const ORDERS = { cited: "Most cited", newest: "Newest", oldest: "Oldest" };
export type Order = keyof typeof ORDERS;

/** Stands for every year before 2000, which have few articles each. */
export const OLDER = 1999;

const yearOf = (article: Article) => Math.max(article.publicationYear, OLDER);

/** The names an article has in a group, each once. */
function namesIn(group: Group, { topic, authors }: Article) {
  if (group === "topic") return topic ? [topic] : [];
  return [...new Set(authors.flatMap((author) => (group === "author" ? author.name : author.institutions)))];
}

function matches(article: Article, { query, years, ...groups }: Filters) {
  const text = query.toLowerCase();
  const has = (name: string) => name.toLowerCase().includes(text);
  return (
    (!text || has(article.title) || article.authors.some(({ name }) => has(name))) &&
    (!years || (yearOf(article) >= years[0] && yearOf(article) <= years[1])) &&
    (["topic", "author", "institution"] as const).every(
      (group) => !groups[group] || namesIn(group, article).includes(groups[group]),
    )
  );
}

/** How many articles each name has, most first. */
function tally(names: string[]) {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * The articles that match, and statistics to filter them further.
 * Each statistic ignores its own filter, so it keeps showing the alternatives.
 */
export function explore(articles: Article[], filters: Filters, order: Order) {
  const matching = (other: Partial<Filters>) => articles.filter((article) => matches(article, { ...filters, ...other }));
  const statistic = (group: Group) =>
    tally(matching({ [group]: "" }).flatMap((article) => namesIn(group, article)));

  const found = matching({});
  if (order === "newest") found.sort((a, b) => b.publicationYear - a.publicationYear);
  if (order === "oldest") found.sort((a, b) => a.publicationYear - b.publicationYear);

  const inAnyYear = matching({ years: undefined });
  const lastYear = Math.max(OLDER, ...articles.map(yearOf));
  const years = Array.from({ length: lastYear - OLDER + 1 }, (_, index) => OLDER + index).map((year) => ({
    year,
    total: articles.filter((article) => yearOf(article) === year).length,
    matching: inAnyYear.filter((article) => yearOf(article) === year).length,
  }));

  return {
    /** Most cited first, unless another order is asked for. */
    found,
    years,
    topic: statistic("topic"),
    author: statistic("author"),
    institution: statistic("institution"),
  };
}

export type Exploration = ReturnType<typeof explore>;
