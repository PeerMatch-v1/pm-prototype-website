import type { Reviewer } from "@/contract/submissions";
import { MATCHES, styleOf } from "./match";

/** A reviewer with their place in the shortlist, from 1. */
export type RankedReviewer = Reviewer & { rank: number };

const countries = new Intl.DisplayNames("en", { type: "region" });

function countryOf({ institution }: Reviewer) {
  return institution?.countryCode ? countries.of(institution.countryCode)! : "Unknown";
}

export function placeOf(reviewer: Reviewer) {
  if (!reviewer.institution) return "Unknown institution";
  return `${reviewer.institution.name}, ${countryOf(reviewer)}`;
}

const EDUCATION = { doctorate: "Doctorate", masters: "Master's", other: "Other degree" };
export const educationName = (education: Reviewer["education"]) => (education ? EDUCATION[education] : "Not recorded");

/** What the shortlist can be filtered by, and the value each reviewer has. */
export const FILTERS = {
  Match: (reviewer: Reviewer) => styleOf(reviewer.match).name,
  Countries: countryOf,
  Education: ({ education }: Reviewer) => educationName(education),
};
export type Filter = { by: keyof typeof FILTERS; value: string };

/** The values reviewers have, with how many have each. Matches go from the strongest, the rest from the most common. */
export function countValues(reviewers: Reviewer[], by: Filter["by"]) {
  const counts = [...Map.groupBy(reviewers, FILTERS[by])].map(([value, { length }]) => ({ value, count: length }));
  if (by !== "Match") return counts.sort((a, b) => b.count - a.count);
  const order = MATCHES.map(({ name }) => name);
  return counts.sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value));
}
