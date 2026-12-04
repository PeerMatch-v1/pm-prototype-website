import { expect, test } from "vitest";
import type { Article } from "@/contract/articles";
import { labelTopics, MAP, placeArticles, type Pair } from "./map-layout";

const articles = Array.from({ length: 40 }, (_, index): Article => ({
  id: `W${index}`,
  title: `Article ${index}`,
  abstract: null,
  doi: null,
  publicationYear: 2020,
  citedByCount: 0,
  topic: index < 20 ? "Drilling" : "Reservoirs",
  field: null,
  authors: [],
}));
// Each topic is a chain of similar articles.
const pairs = articles.slice(1).flatMap(({ id }, index): Pair[] => (index === 19 ? [] : [[`W${index}`, id]]));

test("similar articles sit closer together than the others", () => {
  const places = placeArticles(articles, pairs);
  const distance = (a: string, b: string) =>
    Math.hypot(places.get(a)!.x - places.get(b)!.x, places.get(a)!.y - places.get(b)!.y);
  const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

  const similar = average(pairs.map(([a, b]) => distance(a, b)));
  const any = average(articles.flatMap((a) => articles.map((b) => distance(a.id, b.id))));
  expect(similar).toBeLessThan(any / 2);
});

test("every article is on the map, even when a similar one is missing", () => {
  for (const { x, y } of placeArticles(articles, [["W1", "gone"]]).values()) {
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(MAP.width);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(MAP.height);
  }
});

test("a topic's name is left out when it would cover a larger topic's", () => {
  const places = new Map(articles.map(({ id }) => [id, { x: 100, y: 100 }]));
  expect(labelTopics(articles, places)).toEqual([{ topic: "Drilling", x: 100, y: 100 }]);
});
