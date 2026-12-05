import type { Author } from "./corpus";
import { highestLevel, type EducationLevel } from "./education-level";

const POSITION_POINTS = 50;
const PUBLICATION_POINTS = 20;
const EDUCATION_POINTS: Record<EducationLevel, number> = { doctorate: 30, masters: 18, other: 9 };

/** The authors of an article with their author score, out of 100. The best comes first, and the earlier author when they are equal. */
export function scoreAuthors(authors: Author[]) {
  const mostPublications = Math.max(0, ...authors.map(({ publicationCount }) => publicationCount ?? 0));

  return authors
    .map((author) => {
      const education = highestLevel(author.educationTitles);
      const position = POSITION_POINTS / (author.position + 1);
      const publications = mostPublications
        ? (PUBLICATION_POINTS * Math.log1p(author.publicationCount ?? 0)) / Math.log1p(mostPublications)
        : 0;
      return { ...author, education, score: position + (education ? EDUCATION_POINTS[education] : 0) + publications };
    })
    .sort((a, b) => b.score - a.score || a.position - b.position);
}
