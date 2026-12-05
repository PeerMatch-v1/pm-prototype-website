/** From the lowest to the highest. */
const DEGREES = ["other", "masters", "doctorate"] as const;
export type Degree = (typeof DEGREES)[number];

// For titles in lowercase, without accents or periods.
const POSTDOCTORAL = /\bpost?[- ]?(doc|doutor)/;
const STUDENT = /\b(student|candidate|estudante|alun[oa]|discente|doutorand[oa]|mestrand[oa]|doctorand[oa]?)\b/;
const DOCTORATE = /\b(phd|ph d|dphil|dsc|d sc|deng|edd|dra?|doctor\w*|doutor(a|ado|amento)?|doktor|docteur|livre[- ]docen\w+)\b/;
const MASTERS = /\b(masters?|mestr[ea]|mestrado|maestria|magister|msci?|m sci?|masc|ms|ma|meng|mphil|mtech|mpharm)\b/;

/** People write their degrees freely, in several languages. Someone still studying doesn't have the degree yet. */
function degreeIn(title: string): Degree {
  const text = title
    .normalize("NFD")
    .replace(/[̀-ͯ.]/g, "")
    .toLowerCase();
  if (POSTDOCTORAL.test(text)) return "doctorate";
  if (STUDENT.test(text)) return "other";
  if (DOCTORATE.test(text)) return "doctorate";
  return MASTERS.test(text) ? "masters" : "other";
}

/** The highest degree among the titles, or null when there are none. */
export function highestDegree(titles: string[]): Degree | null {
  const degrees = titles.filter((title) => title.trim()).map(degreeIn);
  return DEGREES.findLast((degree) => degrees.includes(degree)) ?? null;
}
