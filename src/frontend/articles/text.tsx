import type { Article } from "@/contract/articles";
import { OLDER } from "./explore";

export const countArticles = (count: number) => `${count.toLocaleString("en")} ${count === 1 ? "article" : "articles"}`;

export const yearName = (year: number) => (year === OLDER ? `before ${OLDER + 1}` : String(year));

export function yearsName([from, to]: [number, number]) {
  return from === to ? yearName(from) : `${yearName(from)} to ${to}`;
}

export function byline({ authors }: Article) {
  if (authors.length === 0) return "Unknown authors";
  if (authors.length <= 2) return authors.map(({ name }) => name).join(" and ");
  return `${authors[0].name} et al.`;
}

/** The text with a highlighter stroke over what was searched. */
export function Marked({ text, query }: { text: string; query: string }) {
  const start = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (start < 0) return text;
  const end = start + query.length;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}
