import type { Reviewer } from "@/contract/submissions";

const countries = new Intl.DisplayNames("en", { type: "region" });

export function countryOf({ institution }: Reviewer) {
  return institution?.countryCode ? countries.of(institution.countryCode)! : "Unknown";
}

export function placeOf(reviewer: Reviewer) {
  if (!reviewer.institution) return "Unknown institution";
  return `${reviewer.institution.name}, ${countryOf(reviewer)}`;
}
