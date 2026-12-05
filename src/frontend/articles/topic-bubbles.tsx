import { hierarchy, pack } from "d3-hierarchy";
import { useMemo, type ReactNode } from "react";
import { FIELD_KEY } from "./fields";
import { countArticles } from "./text";
import { fitWords, type Topic } from "./topics";

const SIZE = 640;

type Props = {
  topics: Topic[];
  active?: Topic;
  related: { id: string; weight: number }[];
  /** The topics of the institution the pointer is on, if any. */
  spotTopics?: Set<string>;
  onHover: (topic?: string) => void;
  onPick: (topic: string) => void;
  /** Above the bubbles, such as the view switch and the count. */
  children: ReactNode;
};

type Node = { color?: string; children?: Node[] } & Partial<Topic>;

/** Every topic as a bubble, packed by field and sized by its articles. */
export function TopicBubbles({ topics, active, related, spotTopics, onHover, onPick, children }: Props) {
  const packed = useMemo(() => {
    const fields: Node[] = FIELD_KEY.map(({ color }) => ({
      color,
      children: topics.filter((topic) => topic.color === color),
    }));
    const root = hierarchy<Node>({ children: fields })
      .sum((node) => node.articles?.length ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return pack<Node>()
      .size([SIZE, SIZE])
      .padding((node) => (node.depth === 0 ? 14 : 2.5))(root);
  }, [topics]);
  const centers = new Map(packed.leaves().map((leaf) => [leaf.data.id, leaf]));
  const near = new Set(related.map(({ id }) => id));

  return (
    <section className="ar-topics" aria-label="Topics">
      <header>{children}</header>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label="Topics packed by field, sized by their articles"
        onPointerLeave={() => onHover()}
      >
        {packed.children?.map((field) => (
          <circle key={field.data.color} cx={field.x} cy={field.y} r={field.r} className="ar-topics__field" />
        ))}
        {active &&
          related.slice(0, 8).map(({ id, weight }) => {
            const [from, to] = [centers.get(active.id), centers.get(id)];
            if (!from || !to) return null;
            return (
              <line
                key={id}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                className="ar-topics__link"
                strokeWidth={Math.min(5, 1 + weight * 0.4)}
              />
            );
          })}
        {packed.leaves().map((leaf) => {
          const topic = leaf.data as Topic;
          const out = (active && active.id !== topic.id && !near.has(topic.id)) || (spotTopics && !spotTopics.has(topic.id));
          const words = fitWords(topic.id, leaf.r);
          return (
            <g
              key={topic.id}
              className={["ar-bubble", active?.id === topic.id && "is-active", near.has(topic.id) && "is-near", out && "is-out"]
                .filter(Boolean)
                .join(" ")}
              onPointerEnter={() => onHover(topic.id)}
              onClick={() => onPick(topic.id)}
            >
              <circle cx={leaf.x} cy={leaf.y} r={leaf.r} fill={topic.color} />
              {words.length > 0 && (
                <text x={leaf.x} y={leaf.y - ((words.length - 1) * leaf.r * 0.16) / 1.1} fontSize={Math.min(13, leaf.r * 0.3)}>
                  {words.map((line, index) => (
                    <tspan key={index} x={leaf.x} dy={index === 0 ? 0 : "1.15em"}>
                      {line}
                    </tspan>
                  ))}
                </text>
              )}
              <title>{`${topic.id}, ${countArticles(topic.articles.length)}`}</title>
            </g>
          );
        })}
      </svg>
      <ul className="ar-key">
        {FIELD_KEY.map(({ field, color }) => (
          <li key={field}>
            <i style={{ background: color }} />
            {field}
          </li>
        ))}
      </ul>
      <small>Each bubble is a topic, sized by its articles. Point at one to see where it is written and its related topics.</small>
    </section>
  );
}
