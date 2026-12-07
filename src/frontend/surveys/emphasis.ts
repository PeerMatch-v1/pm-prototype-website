export type Span = { text: string; strong?: true; em?: true };

// **bold** (also __bold__), loose about inner spaces since the model sometimes writes "** word**".
const STRONG = /\*\*((?:[^*\n]|\*(?!\*))+?)\*\*|__([^_\n]+?)__/g;
// *italic*, only when the asterisks hug the words, so "2 * 3 * 4" stays as it is.
const EM = /(?<![*\w])\*(?![\s*])([^*\n]+?)(?<!\s)\*(?![*\w])/g;

/**
 * Splits the model's text into spans, turning its Markdown emphasis into flags.
 * Anything not closed (yet, while the answer streams) stays as written.
 */
export function splitEmphasis(text: string): Span[] {
  return splitBy(text, STRONG, (inner) => ({ strong: true, inner: inner.trim() })).flatMap((span) =>
    splitBy(span.text, EM, (inner) => ({ em: true, inner })).map((part) => ({ ...span, ...part })),
  );
}

function splitBy(
  text: string,
  pattern: RegExp,
  mark: (inner: string) => { inner: string; strong?: true; em?: true },
): Span[] {
  const spans: Span[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const { inner, ...flags } = mark(match[1] ?? match[2]);
    if (match.index > last) spans.push({ text: text.slice(last, match.index) });
    spans.push({ text: inner, ...flags });
    last = match.index + match[0].length;
  }
  if (last < text.length) spans.push({ text: text.slice(last) });
  return spans;
}
