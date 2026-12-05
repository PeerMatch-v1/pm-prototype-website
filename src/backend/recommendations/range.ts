import type { Author } from "./corpus";

/** How far from a place reviewers can be. */
export type Range = { latitude: number; longitude: number; kilometers: number };

type Place = { latitude: number; longitude: number };

const EARTH_RADIUS = 6371;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The great-circle distance, in kilometers. */
function distanceBetween(a: Place, b: Place) {
  const latitude = Math.sin(radians(b.latitude - a.latitude) / 2) ** 2;
  const longitude = Math.sin(radians(b.longitude - a.longitude) / 2) ** 2;
  const chord = latitude + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * longitude;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(chord)));
}

/** The first located institution the author had on the article. */
export function institutionOf({ institutions }: Pick<Author, "institutions">) {
  const located = institutions.find(({ latitude, longitude }) => latitude !== null && longitude !== null);
  return located ?? institutions[0] ?? null;
}

/** Without a range, everyone is in it. With one, an author without a known location is not. */
export function isInRange(author: Pick<Author, "institutions">, range?: Range) {
  if (!range) return true;
  const { latitude = null, longitude = null } = institutionOf(author) ?? {};
  if (latitude === null || longitude === null) return false;
  return distanceBetween(range, { latitude, longitude }) <= range.kilometers;
}
