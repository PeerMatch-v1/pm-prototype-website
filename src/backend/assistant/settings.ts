/** What limits the articles a survey's searches return. The model can't change them. */
export type SurveySettings = {
  /** How many articles a search returns. */
  articles: number;
  /** The fields of the articles' primary topic. Empty for any field. */
  fields: string[];
  minCitedBy: number | null;
  /** Publication years, both included. */
  yearFrom: number | null;
  yearTo: number | null;
};

/** The settings in words, for the model. */
export function describeSettings({ articles, fields, minCitedBy, yearFrom, yearTo }: SurveySettings) {
  const limits = [
    `Each search returns at most ${articles} articles`,
    fields.length > 0 ? `only from the fields ${fields.join(", ")}` : "from any field",
    minCitedBy !== null && `cited by at least ${minCitedBy} works`,
    yearFrom !== null && yearTo !== null && `published from ${yearFrom} to ${yearTo}`,
    yearFrom !== null && yearTo === null && `published in ${yearFrom} or later`,
    yearFrom === null && yearTo !== null && `published in ${yearTo} or earlier`,
  ].filter(Boolean);
  return `${limits.join(", ")}. The user sets these limits, and you can't change them.`;
}
