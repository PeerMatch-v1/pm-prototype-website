import type { Article } from "@/contract/articles";
import { colorOf } from "./fields";
import { placeArticles, type Pair, type Point } from "./map-layout";

/** A topic and its articles, in the color of its field. */
export type Topic = { id: string; articles: Article[]; color: string };

/** How many pairs of similar articles join two topics. */
export type Edge = { pair: Pair; weight: number };

/** Smaller topics are left out of the network. */
const MIN_TOPIC = 3;

/** Every topic with a name, however small. */
export function allTopics(articles: Article[]): Topic[] {
  return [...Map.groupBy(articles, ({ topic }) => topic ?? "")]
    .filter(([name]) => name)
    .map(([id, group]) => ({ id, articles: group, color: colorOf(group[0]) }));
}

/** The topics joined by similar articles, and a place for each, so joined topics sit close together. */
export function topicGraph(articles: Article[], pairs: Pair[]) {
  const topics = allTopics(articles).filter(({ articles: group }) => group.length >= MIN_TOPIC);
  const topicOf = new Map(articles.map(({ id, topic }) => [id, topic ?? ""]));
  const kept = new Set(topics.map(({ id }) => id));
  const weights = new Map<string, number>();
  for (const [a, b] of pairs) {
    const [x, y] = [topicOf.get(a) ?? "", topicOf.get(b) ?? ""].sort();
    if (x === y || !kept.has(x) || !kept.has(y)) continue;
    weights.set(`${x}\n${y}`, (weights.get(`${x}\n${y}`) ?? 0) + 1);
  }
  const edges: Edge[] = [...weights].map(([key, weight]) => ({ pair: key.split("\n") as Pair, weight }));
  // Topics joined to no other one would fly to the edges and squash the rest.
  const joined = new Set(edges.flatMap(({ pair }) => pair));
  const shown = topics.filter(({ id }) => joined.has(id));
  const places = placeArticles(
    shown.map(({ id }) => ({ id }) as Article),
    edges.map(({ pair }) => pair),
  );
  return { topics: shown, edges, places };
}

/** The topics most similar to this one, strongest first. */
export function relatedTo(topic: string, edges: Edge[]) {
  return edges
    .filter(({ pair }) => pair.includes(topic))
    .map(({ pair, weight }) => ({ id: pair[0] === topic ? pair[1] : pair[0], weight }))
    .sort((a, b) => b.weight - a.weight);
}

/** Topic names that fit without covering each other, largest topics first. */
export function fittingLabels(topics: Topic[], places: Map<string, Point>, size: number, max: number) {
  const boxes: (Point & { width: number })[] = [];
  const shown: Topic[] = [];
  for (const topic of topics.toSorted((a, b) => b.articles.length - a.articles.length)) {
    const place = places.get(topic.id);
    if (!place || shown.length >= max) continue;
    const width = topic.id.length * size * 0.55;
    const covers = boxes.some(
      (box) => Math.abs(box.y - place.y) < size * 1.3 && Math.abs(box.x - place.x) < (box.width + width) / 2 + 6,
    );
    if (covers) continue;
    boxes.push({ ...place, width });
    shown.push(topic);
  }
  return shown;
}

/** Stretches the places over a box of this size, keeping a margin inside it. */
export function refit(places: Map<string, Point>, width: number, height: number, marginY: number, marginX = marginY) {
  const all = [...places.values()];
  const [minX, maxX] = [Math.min(...all.map(({ x }) => x)), Math.max(...all.map(({ x }) => x))];
  const [minY, maxY] = [Math.min(...all.map(({ y }) => y)), Math.max(...all.map(({ y }) => y))];
  return new Map(
    [...places].map(([id, { x, y }]) => [
      id,
      {
        x: marginX + ((x - minX) / (maxX - minX || 1)) * (width - 2 * marginX),
        y: marginY + ((y - minY) / (maxY - minY || 1)) * (height - 2 * marginY),
      },
    ]),
  );
}

/** The name broken into lines that fit in a circle, or nothing if the circle is too small. */
export function fitWords(name: string, radius: number) {
  if (radius < 26) return [];
  const perLine = Math.max(6, Math.floor(radius / 4.2));
  const lines: string[] = [];
  for (const word of name.split(" ")) {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length <= perLine) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const most = Math.max(1, Math.floor(radius / 13));
  return lines.length > most
    ? [...lines.slice(0, most - 1), `${lines.slice(most - 1).join(" ").slice(0, perLine - 1)}…`]
    : lines;
}
