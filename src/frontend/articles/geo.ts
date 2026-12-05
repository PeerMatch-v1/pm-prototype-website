import type { Article, Place } from "@/contract/articles";
import { colorOf, OTHER } from "./fields";

/** An institution on the world map, with the articles its authors wrote there. */
export type Spot = Place & { articleIds: string[]; color: string };

/** Two institutions whose authors wrote articles together. */
export type Link = { from: Spot; to: Spot; articleIds: string[] };

const institutionsOf = (article: Article) => [...new Set(article.authors.flatMap(({ institutions }) => institutions))];

/** Every located institution, colored by the field most of its articles have. */
export function spotsOf(articles: Article[], places: Place[]): Spot[] {
  const byName = new Map(places.map((place) => [place.name, place]));
  const spots = new Map<string, { place: Place; articles: Article[] }>();
  for (const article of articles) {
    for (const name of institutionsOf(article)) {
      const place = byName.get(name);
      if (!place) continue;
      const spot = spots.get(name) ?? { place, articles: [] };
      spot.articles.push(article);
      spots.set(name, spot);
    }
  }
  return [...spots.values()].map(({ place, articles: theirs }) => {
    const colors = Map.groupBy(theirs, colorOf);
    const [color] = [...colors].sort((a, b) => b[1].length - a[1].length)[0] ?? [OTHER];
    return { ...place, color, articleIds: theirs.map(({ id }) => id) };
  });
}

/** The pairs of institutions that wrote together, most shared articles first. */
export function linksOf(articles: Article[], spots: Spot[], limit = 400): Link[] {
  const byName = new Map(spots.map((spot) => [spot.name, spot]));
  const links = new Map<string, Link>();
  for (const article of articles) {
    const located = institutionsOf(article).flatMap((name) => byName.get(name) ?? []);
    for (const [index, from] of located.entries()) {
      for (const to of located.slice(index + 1)) {
        const [a, b] = from.name < to.name ? [from, to] : [to, from];
        const key = `${a.name}|${b.name}`;
        const link = links.get(key) ?? { from: a, to: b, articleIds: [] };
        link.articleIds.push(article.id);
        links.set(key, link);
      }
    }
  }
  return [...links.values()]
    .filter(({ from, to }) => from.latitude !== to.latitude || from.longitude !== to.longitude)
    .sort((a, b) => b.articleIds.length - a.articleIds.length)
    .slice(0, limit);
}

/** A curved line between two places, bending away from the equator. */
export function arc(from: Spot, to: Spot, steps = 32): [number, number][] {
  const [x1, y1, x2, y2] = [from.longitude, from.latitude, to.longitude, to.latitude];
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  const [dx, dy] = [x2 - x1, y2 - y1];
  const length = Math.hypot(dx, dy);
  // The bend is perpendicular to the line, a fifth of its length.
  let [nx, ny] = [-dy / length, dx / length];
  if (ny < 0) [nx, ny] = [-nx, -ny];
  const [cx, cy] = [mx + nx * length * 0.2, my + ny * length * 0.2];
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2];
  });
}

/** The institutions whose articles are similar to this one's, most similar articles first. */
export function similarLinksOf(spot: Spot, spots: Spot[], pairs: [string, string][]): Link[] {
  const spotsOf = new Map<string, Spot[]>();
  for (const other of spots) {
    for (const id of other.articleIds) spotsOf.set(id, [...(spotsOf.get(id) ?? []), other]);
  }
  const mine = new Set(spot.articleIds);
  const links = new Map<string, Link>();
  for (const [first, second] of pairs) {
    const other = mine.has(first) && !mine.has(second) ? second : mine.has(second) && !mine.has(first) ? first : undefined;
    if (!other) continue;
    for (const to of spotsOf.get(other) ?? []) {
      if (to.name === spot.name) continue;
      const link = links.get(to.name) ?? { from: spot, to, articleIds: [] };
      if (!link.articleIds.includes(other)) link.articleIds.push(other);
      links.set(to.name, link);
    }
  }
  return [...links.values()]
    .filter(({ to }) => to.latitude !== spot.latitude || to.longitude !== spot.longitude)
    .sort((a, b) => b.articleIds.length - a.articleIds.length);
}
