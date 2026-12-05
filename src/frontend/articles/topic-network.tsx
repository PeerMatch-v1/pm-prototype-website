import { useMemo } from "react";
import { FIELD_KEY } from "./fields";
import type { Point } from "./map-layout";
import { countArticles } from "./text";
import { fittingLabels, refit, relatedTo, type Topic, type topicGraph } from "./topics";

const SIZE = { width: 1600, height: 560 };

type Props = {
  graph: ReturnType<typeof topicGraph>;
  active?: Topic;
  onHover: (topic?: string) => void;
  onPick: (topic: string) => void;
};

/** Every joined topic, with every similarity between them and as many names as fit. */
export function TopicNetwork({ graph, active, onHover, onPick }: Props) {
  // Wide side margins keep the names of the outer topics inside.
  const places = useMemo(() => refit(graph.places, SIZE.width, SIZE.height, 50, 190), [graph.places]);
  const labels = useMemo(() => fittingLabels(graph.topics, places, 14, 45), [graph.topics, places]);
  const near = new Set(active ? relatedTo(active.id, graph.edges).map(({ id }) => id) : []);
  const strongest = Math.max(...graph.edges.map(({ weight }) => weight));
  const radius = (topic: Topic) => 5 + Math.sqrt(topic.articles.length) * 2.6;
  const stateOf = (topic: Topic) =>
    active?.id === topic.id ? "is-active" : near.has(topic.id) ? "is-near" : active ? "is-out" : "";

  return (
    <section className="ar-network" aria-label="Topics joined by similar articles">
      <header>
        <h2>Topics, joined by similar articles</h2>
        {active ? (
          <p style={{ "--topic": active.color } as React.CSSProperties}>
            <i /> {active.id} · {countArticles(active.articles.length)}
          </p>
        ) : (
          <p>Point at anything to see it here, in the bubbles and on the world above.</p>
        )}
        <ul className="ar-key">
          {FIELD_KEY.map(({ field, color }) => (
            <li key={field}>
              <i style={{ background: color }} />
              {field}
            </li>
          ))}
        </ul>
      </header>
      <svg
        viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
        role="img"
        aria-label="Topics joined by similar articles"
        onPointerLeave={() => onHover()}
      >
        {graph.edges
          .toSorted((a, b) => a.weight - b.weight)
          .map(({ pair: [a, b], weight }) => {
            const [from, to] = [places.get(a), places.get(b)];
            if (!from || !to) return null;
            const lit = active && (a === active.id || b === active.id);
            return (
              <path
                key={`${a} ${b}`}
                d={curve(from, to)}
                className={lit ? "ar-network__edge is-lit" : active ? "ar-network__edge is-out" : "ar-network__edge"}
                style={{
                  strokeWidth: 0.8 + (weight / strongest) * 6,
                  opacity: active ? undefined : 0.25 + (weight / strongest) * 0.6,
                }}
              />
            );
          })}
        {graph.topics.map((topic) => {
          const { x, y } = places.get(topic.id)!;
          return (
            <circle
              key={topic.id}
              cx={x}
              cy={y}
              r={radius(topic)}
              fill={topic.color}
              className={`ar-network__node ${stateOf(topic)}`}
              onPointerEnter={() => onHover(topic.id)}
              onClick={() => onPick(topic.id)}
            >
              <title>{`${topic.id}, ${countArticles(topic.articles.length)}`}</title>
            </circle>
          );
        })}
        {graph.topics
          .filter((topic) => labels.includes(topic) || topic.id === active?.id || near.has(topic.id))
          .map((topic) => {
            const { x, y } = places.get(topic.id)!;
            return (
              <text
                key={topic.id}
                x={x}
                y={y - radius(topic) - 5}
                className={stateOf(topic) === "is-out" ? "ar-network__label is-out" : "ar-network__label"}
              >
                {topic.id}
              </text>
            );
          })}
      </svg>
    </section>
  );
}

/** A line between two points, bent a little so crossing lines can be told apart. */
function curve(from: Point, to: Point) {
  const [mx, my] = [(from.x + to.x) / 2, (from.y + to.y) / 2];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  return `M${from.x},${from.y} Q${mx - dy * 0.15},${my + dx * 0.15} ${to.x},${to.y}`;
}
