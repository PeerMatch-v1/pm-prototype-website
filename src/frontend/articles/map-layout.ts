import type { Article, SimilarArticlesResponse } from "@/contract/articles";

export type Point = { x: number; y: number };
export type Pair = SimilarArticlesResponse["pairs"][number];

/** The map's own units. The screen scales them. */
export const MAP = { width: 1600, height: 900 };

/** The height of a topic's name. */
export const LABEL_SIZE = 17;

const STEPS = 260;
/** Smaller topics have no name on the map. */
const MIN_ARTICLES_TO_LABEL = 7;

/** Places every article so that similar ones sit close together. The same articles always get the same places. */
export function placeArticles(articles: Article[], pairs: Pair[]): Map<string, Point> {
  const indexes = new Map(articles.map(({ id }, index) => [id, index]));
  const links = pairs.flatMap(([first, second]) => {
    const [a, b] = [indexes.get(first), indexes.get(second)];
    return a === undefined || b === undefined ? [] : [[a, b]];
  });
  // A spiral, so that no two articles start in the same place.
  const x = articles.map((_, i) => 1.6 * Math.sqrt(i + 1) * Math.cos(i * 2.4));
  const y = articles.map((_, i) => Math.sqrt(i + 1) * Math.sin(i * 2.4));

  for (let step = 0; step < STEPS; step++) {
    // Everything is drawn to the center, articles push each other away, and similar ones pull together.
    const moveX = x.map((value) => -value * 0.06);
    const moveY = y.map((value) => -value * 0.11);
    const push = (i: number, j: number, force: number) => {
      const [byX, byY] = [(x[i] - x[j]) * force, (y[i] - y[j]) * force];
      moveX[i] += byX;
      moveY[i] += byY;
      moveX[j] -= byX;
      moveY[j] -= byY;
    };
    for (let i = 0; i < x.length; i++) {
      for (let j = 0; j < i; j++) push(i, j, 1.2 / ((x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2 + 0.05));
    }
    for (const [i, j] of links) push(i, j, -0.22 * Math.hypot(x[i] - x[j], y[i] - y[j]));

    // Shorter and shorter moves let the map settle.
    const longest = 1.6 * (1 - step / STEPS) + 0.01;
    for (let i = 0; i < x.length; i++) {
      const length = Math.hypot(moveX[i], moveY[i]);
      const scale = length > longest ? longest / length : 1;
      x[i] += moveX[i] * scale;
      y[i] += moveY[i] * scale;
    }
  }

  const fitX = fit(x, MAP.width, 110);
  const fitY = fit(y, MAP.height, 80);
  return new Map(articles.map(({ id }, i) => [id, { x: fitX[i], y: fitY[i] }]));
}

/** Stretches the values over the size. The few farthest stop at the edge, or they would squash the rest. */
function fit(values: number[], size: number, margin: number) {
  const sorted = values.toSorted((a, b) => a - b);
  const skipped = Math.floor(values.length * 0.008);
  const low = sorted[skipped];
  const high = sorted[sorted.length - 1 - skipped];
  return values.map((value) => {
    const place = high > low ? (value - low) / (high - low) : 0.5;
    return margin + Math.min(1.03, Math.max(-0.03, place)) * (size - 2 * margin);
  });
}

/** The names of the largest topics, each in the middle of its articles. Skips names that would cover another. */
export function labelTopics(articles: Article[], places: Map<string, Point>) {
  const byTopic = Map.groupBy(articles, ({ topic }) => topic);
  const labels: (Point & { topic: string })[] = [];
  for (const [topic, group] of [...byTopic].sort((a, b) => b[1].length - a[1].length)) {
    if (!topic || group.length < MIN_ARTICLES_TO_LABEL) continue;
    const middle = (axis: "x" | "y") => group.map(({ id }) => places.get(id)![axis]).sort((a, b) => a - b)[group.length >> 1];
    const label = { topic, x: middle("x"), y: middle("y") };
    const covers = labels.some(
      (other) =>
        Math.abs(other.y - label.y) < LABEL_SIZE * 1.5 &&
        Math.abs(other.x - label.x) < (other.topic.length + topic.length) * LABEL_SIZE * 0.3 + 8,
    );
    if (!covers) labels.push(label);
  }
  return labels;
}
