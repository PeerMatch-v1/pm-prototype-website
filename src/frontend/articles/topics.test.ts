import { expect, test } from "vitest";
import type { Article } from "@/contract/articles";
import type { Pair } from "./map-layout";
import { allTopics, fitWords, refit, relatedTo, topicGraph } from "./topics";

const article = (id: string, topic: string | null, field: string | null = "Energy"): Article => ({
  id,
  title: id,
  abstract: null,
  doi: null,
  publicationYear: 2020,
  citedByCount: 0,
  topic,
  field,
  authors: [],
});
const many = (topic: string, count: number, field?: string) =>
  Array.from({ length: count }, (_, index) => article(`${topic}${index}`, topic, field));

test("every named topic is listed, in the color of its field", () => {
  const topics = allTopics([...many("Drilling", 2), article("N", null), ...many("Soil", 1, "Biology")]);
  expect(topics.map(({ id, articles }) => [id, articles.length])).toEqual([
    ["Drilling", 2],
    ["Soil", 1],
  ]);
  expect(topics[0].color).not.toBe(topics[1].color);
});

test("topics are joined by how many of their articles are similar", () => {
  const articles = [...many("Drilling", 3), ...many("Reservoirs", 3), ...many("Alone", 3)];
  const pairs: Pair[] = [
    ["Drilling0", "Reservoirs0"],
    ["Reservoirs1", "Drilling2"],
    ["Drilling0", "Drilling1"],
  ];
  const graph = topicGraph(articles, pairs);
  expect(graph.edges).toEqual([{ pair: ["Drilling", "Reservoirs"], weight: 2 }]);
  // A topic joined to none is left out, so it can't squash the drawing.
  expect(graph.topics.map(({ id }) => id)).toEqual(["Drilling", "Reservoirs"]);
  expect([...graph.places.keys()]).toEqual(["Drilling", "Reservoirs"]);
});

test("topics with too few articles are left out of the network", () => {
  const graph = topicGraph([...many("Drilling", 3), ...many("Tiny", 2)], [["Drilling0", "Tiny0"]]);
  expect(graph.edges).toEqual([]);
});

test("related topics come strongest first", () => {
  const edges = [
    { pair: ["A", "B"] as Pair, weight: 1 },
    { pair: ["C", "A"] as Pair, weight: 4 },
    { pair: ["B", "C"] as Pair, weight: 9 },
  ];
  expect(relatedTo("A", edges)).toEqual([
    { id: "C", weight: 4 },
    { id: "B", weight: 1 },
  ]);
});

test("places are stretched over the box, inside its margins", () => {
  const places = refit(
    new Map([
      ["a", { x: -5, y: 2 }],
      ["b", { x: 5, y: 4 }],
    ]),
    200,
    100,
    10,
    20,
  );
  expect(places.get("a")).toEqual({ x: 20, y: 10 });
  expect(places.get("b")).toEqual({ x: 180, y: 90 });
});

test("a name only fits in a circle large enough for it", () => {
  expect(fitWords("Reservoir Engineering", 20)).toEqual([]);
  expect(fitWords("Reservoir Engineering", 60)).toEqual(["Reservoir", "Engineering"]);
  // A name with more lines than fit ends early.
  const cut = fitWords("Petroleum Processing and Analysis", 30);
  expect(cut).toHaveLength(2);
  expect(cut.at(-1)).toMatch(/…$/);
});
