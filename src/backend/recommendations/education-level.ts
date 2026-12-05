/** From the lowest to the highest. */
const LEVELS = ["other", "masters", "doctorate"] as const;
export type EducationLevel = (typeof LEVELS)[number];

// For titles in lowercase, without accents or periods.
const POSTDOCTORAL = /\bpost?[- ]?(doc|doutor)/;
const STUDENT = /\b(student|candidate|estudante|alun[oa]|discente|doutorand[oa]|mestrand[oa]|doctorand[oa]?)\b/;
const DOCTORATE = /\b(phd|ph d|dphil|dsc|d sc|deng|edd|dra?|doctor\w*|doutor(a|ado|amento)?|doktor|docteur|livre[- ]docen\w+)\b/;
const MASTERS = /\b(masters?|mestr[ea]|mestrado|maestria|magister|msci?|m sci?|masc|ms|ma|meng|mphil|mtech|mpharm)\b/;

/** People write their titles freely, in several languages. Someone still studying doesn't have the title yet. */
function levelIn(title: string): EducationLevel {
  const text = title
    .normalize("NFD")
    .replace(/[̀-ͯ.]/g, "")
    .toLowerCase();
  if (POSTDOCTORAL.test(text)) return "doctorate";
  if (STUDENT.test(text)) return "other";
  if (DOCTORATE.test(text)) return "doctorate";
  return MASTERS.test(text) ? "masters" : "other";
}

/** The highest level among the titles, or null when there are none. */
export function highestLevel(titles: string[]): EducationLevel | null {
  const levels = titles.filter((title) => title.trim()).map(levelIn);
  return LEVELS.findLast((level) => levels.includes(level)) ?? null;
}
