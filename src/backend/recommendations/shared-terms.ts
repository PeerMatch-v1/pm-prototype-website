import type { Corpus } from "./corpus";

const MOST_TERMS = 6;
const SHORTEST_TERM = 3;
// Together these keep terms about the subject, such as "lipase", and drop words such as "benefit".
const MOST_COMMON = 0.12;
const LEAST_KEYWORD_SHARE = 0.25;

type Text = { title: string; abstract: string | null };

function wordsOf({ title, abstract }: Text) {
  const words = `${title} ${abstract ?? ""}`.toLowerCase().match(/\p{L}+/gu) ?? [];
  return new Set(words.filter((word) => word.length >= SHORTEST_TERM));
}

/** The words of a text that could be distinctive, also in the singular. */
export function termsOf(text: Text) {
  return [...new Set([...wordsOf(text)].flatMap((word) => [word, word.replace(/s$/, "")]))];
}

/** The most distinctive terms both texts use, rarest first. A term also stands for its plural. */
export function sharedTerms(a: Text, b: Text, uses: Awaited<ReturnType<Corpus["measureTerms"]>>) {
  const texts = [wordsOf(a), wordsOf(b)];
  const isShared = (term: string) =>
    texts.every((words) => words.has(term) || words.has(`${term}s`)) && texts.some((words) => words.has(term));

  return uses
    .filter(({ usage, keywordShare }) => usage <= MOST_COMMON && keywordShare >= LEAST_KEYWORD_SHARE)
    .sort((a, b) => a.usage - b.usage)
    .map(({ term }) => term)
    .filter(isShared)
    .filter((term, _, shared) => !(term.endsWith("s") && shared.includes(term.slice(0, -1))))
    .slice(0, MOST_TERMS);
}
