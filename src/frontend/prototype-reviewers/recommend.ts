// PROTOTYPE, throw away.
import data from "./data.json";

export const { submission } = data;
export type Article = (typeof data.articles)[number];
export type Options = { articles: number; perArticle: number; prefer: keyof typeof PREFER };

const DEGREES: Record<string, number> = { Doctorate: 3, "Master's": 2, "Other degree": 1 };
type Person = Article["authors"][number];

export const PREFER = {
  position: { label: "Author position", value: (p: Person) => -p.position },
  education: { label: "Education", value: (p: Person) => DEGREES[p.education ?? ""] ?? 0 },
  citations: { label: "Citations", value: (p: Person) => p.citations },
};

export type Reviewer = Person & { rank: number; match: number; article: Article };

/** Goes through the closest articles in order. Nobody appears twice, and ties go to the earlier author. */
export function recommend({ articles, perArticle, prefer }: Options) {
  const seen = new Set<string>();
  const reviewers: Reviewer[] = [];
  for (const article of data.articles.slice(0, articles)) {
    const { value } = PREFER[prefer];
    const picked = article.authors
      .filter((p) => !seen.has(p.id))
      .sort((a, b) => value(b) - value(a) || a.position - b.position)
      .slice(0, perArticle);
    for (const person of picked) {
      seen.add(person.id);
      reviewers.push({ ...person, article, match: article.match, rank: reviewers.length + 1 });
    }
  }
  return reviewers;
}

/** Darker is closer. */
export const STEPS = [
  { from: 0.7, color: "#0e3d7e", text: "#fff", label: "70% or more" },
  { from: 0.65, color: "#1b64be", text: "#fff", label: "65–70%" },
  { from: 0.6, color: "#338ced", text: "#0A1830", label: "60–65%" },
  { from: 0, color: "#84b9f3", text: "#0A1830", label: "Under 60%" },
];
export const stepOf = (match: number) => STEPS.find((s) => match >= s.from)!;
export const percent = (match: number) => `${Math.round(match * 100)}%`;
export const placeOf = (p: Person) => (p.place ? [p.place.name, p.place.country].filter(Boolean).join(", ") : "Unknown institution");
export const positionOf = (p: Person) => {
  const n = p.position + 1;
  return `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"} author`;
};
