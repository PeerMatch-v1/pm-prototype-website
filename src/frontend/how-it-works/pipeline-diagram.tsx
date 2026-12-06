"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { SAMPLE, SAMPLE_VECTOR, STAGES, type Row, type Stage } from "./pipeline";

/** How long each stage plays, in milliseconds. */
export const STAGE_MS = 5600;

const SERVICES = {
  openrouter: { icon: "🧠", title: "OpenRouter", via: "LangChain · embedQuery" },
  neon: { icon: "🐘", title: "Neon Postgres", via: "Drizzle · cosine distance" },
} as const;

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

/** The sample's rows, the ones it marks as a sorting order included. */
const rowsOf = (stage: Stage): Row[] => (stage.sample.kind === "rows" ? stage.sample.rows : []);

function TextScene() {
  const parts = [
    { name: "Title", text: SAMPLE.title },
    { name: "Abstract", text: "Lipases are versatile biocatalysts, but free enzymes are hard to recover…" },
    { name: "Keywords", text: SAMPLE.keywords.join(", ") },
  ];
  return (
    <div className="hw-sc hw-sc--split">
      <div className="hw-sc__col">
        {parts.map((part, index) => (
          <div key={part.name} className="hw-sc__field hw-in-left" style={delay(index * 0.35)}>
            <small>{part.name}</small>
            <span>{part.text}</span>
          </div>
        ))}
      </div>
      <span className="hw-sc__arrow hw-in-fade" style={delay(1.3)}>
        →
      </span>
      <div className="hw-sc__doc hw-in-pop" style={delay(1.7)}>
        <small>One text, blank lines between</small>
        {parts.map((part, index) => (
          <span key={part.name} className="hw-in-fade" style={delay(2 + index * 0.3)}>
            {part.text}
          </span>
        ))}
      </div>
    </div>
  );
}

function EmbedScene() {
  return (
    <div className="hw-sc hw-sc--split">
      <div className="hw-sc__doc hw-sc__doc--small hw-fly" style={delay(0.2)}>
        <small>Text</small>
        <span>{SAMPLE.title}</span>
      </div>
      <div className="hw-sc__model hw-in-pop" style={delay(0.3)}>
        <small>LangChain</small>
        <b>OpenAIEmbeddings</b>
        <span className="hw-sc__think" />
        <small>OpenRouter · text-embedding-3-small</small>
      </div>
      <div className="hw-sc__vector">
        <div className="hw-sc__bars">
          {SAMPLE_VECTOR.slice(0, 48).map((value, index) => (
            <i
              key={index}
              className={value < 0 ? "is-negative" : undefined}
              style={{ height: `${20 + Math.abs(value) * 700}%`, animationDelay: `${1.6 + index * 0.035}s` }}
            />
          ))}
        </div>
        <p className="hw-in-fade" style={delay(3.4)}>
          <b>1536 numbers</b>, checked by Zod
        </p>
      </div>
    </div>
  );
}

/** Rows that arrive in a shuffled order and then slide into their ranked places. */
function SearchScene({ stage }: { stage: Stage }) {
  const rows = rowsOf(stage);
  const ranked = rows.slice(0, 4);
  const arrival = [2, 0, 3, 1];
  return (
    <div className="hw-sc hw-sc--split">
      <div className="hw-sc__chip hw-in-left">
        <small>Submission</small>
        <b>[0.012, −0.044, …]</b>
      </div>
      <span className="hw-sc__arrow hw-in-fade" style={delay(0.4)}>
        ⇄
      </span>
      <ol className="hw-sc__rows">
        {ranked.map((row, index) => (
          <li
            key={index}
            className="hw-sc__row hw-sort"
            style={{ "--from": `${(arrival[index] - index) * 44}px`, animationDelay: `${0.5 + index * 0.15}s` } as CSSProperties}
          >
            <span>{row.label}</span>
            <b className="hw-in-fade" style={delay(2.6)}>
              {row.value}
            </b>
          </li>
        ))}
        {rows[4] && (
          <li className="hw-sc__more hw-in-fade" style={delay(3)}>
            {rows[4].label}
          </li>
        )}
      </ol>
    </div>
  );
}

/** Rows where some are crossed out and leave, and the rest are kept. */
function FilterScene({ stage }: { stage: Stage }) {
  return (
    <ol className="hw-sc hw-sc__rows hw-sc__rows--wide">
      {rowsOf(stage).map((row, index) => (
        <li
          key={index}
          className={["hw-sc__row hw-in-left", row.out && "hw-leave", row.best && "hw-keep"].filter(Boolean).join(" ")}
          style={{ animationDelay: `${index * 0.2}s, ${1.6 + index * 0.25}s` }}
        >
          <span>
            <span className="hw-sc__name" style={delay(2 + index * 0.25)}>
              {row.label}
            </span>
            {row.note && (
              <small className="hw-in-fade" style={delay(1.4 + index * 0.25)}>
                {row.note}
              </small>
            )}
          </span>
          {row.value && <b>{row.value}</b>}
          {row.out && <em aria-hidden="true">✕</em>}
        </li>
      ))}
    </ol>
  );
}

/** Each author's score fills up, part by part. */
function ScoreScene({ stage }: { stage: Stage }) {
  const kinds = ["Position", "Degree", "Papers"];
  return (
    <div className="hw-sc">
      <ol className="hw-sc__scores">
        {rowsOf(stage).map((row, index) => {
          const parts = (row.note ?? "").split("+").map((part) => Number(part.trim()));
          return (
            <li key={index} className="hw-in-left" style={delay(index * 0.2)}>
              <span>{row.label}</span>
              <div className="hw-sc__score" aria-hidden="true">
                {parts.map((points, part) => (
                  <i
                    key={part}
                    className={`hw-grow is-part-${part}`}
                    style={{ width: `${points}%`, animationDelay: `${0.8 + index * 0.3 + part * 0.45}s` }}
                  />
                ))}
              </div>
              <b className="hw-in-pop" style={delay(2.4 + index * 0.3)}>
                {row.value}
              </b>
            </li>
          );
        })}
      </ol>
      <p className="hw-sc__legend">
        {kinds.map((kind, part) => (
          <span key={kind}>
            <i className={`is-part-${part}`} /> {kind}
          </span>
        ))}
      </p>
    </div>
  );
}

function ShortlistScene({ stage }: { stage: Stage }) {
  return (
    <ol className="hw-sc hw-sc__rows hw-sc__rows--wide">
      {rowsOf(stage).map((row, index) => (
        <li key={index} className="hw-sc__row hw-sc__reviewer hw-in-left" style={delay(0.3 + index * 0.45)}>
          <span className="hw-sc__rank">{index + 1}</span>
          <span>
            {row.label}
            <small>{row.note}</small>
          </span>
          <b className="hw-in-pop" style={delay(0.8 + index * 0.45)}>
            {row.value}
          </b>
        </li>
      ))}
    </ol>
  );
}

function Scene({ stage }: { stage: Stage }) {
  switch (stage.id) {
    case "text":
      return <TextScene />;
    case "embed":
      return <EmbedScene />;
    case "search":
      return <SearchScene stage={stage} />;
    case "score":
      return <ScoreScene stage={stage} />;
    case "shortlist":
      return <ShortlistScene stage={stage} />;
    default:
      return <FilterScene stage={stage} />;
  }
}

type Props = {
  current: number;
  playing: boolean;
  onPick: (index: number) => void;
  onPlay: (playing: boolean) => void;
  /** The diagram came into view for the first time. */
  onSeen: () => void;
};

/**
 * The stages as an animated diagram: data runs from stage to stage and out to the services, and the current
 * stage plays a scene of its made-up example. It plays by itself once on screen; picking a stage stops it.
 */
export function PipelineDiagram({ current, playing, onPick, onPlay, onSeen }: Props) {
  const stage = STAGES[current];
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        onSeen();
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [onSeen]);

  return (
    <div className="hw-pd" ref={box}>
      <div className="hw-pd__flow">
        {STAGES.map((item, index) =>
          item.service ? (
            <div
              key={`service-${item.id}`}
              className={index === current ? "hw-pd__service is-active" : "hw-pd__service"}
              style={{ gridColumn: index + 1 }}
            >
              <span aria-hidden="true">{SERVICES[item.service].icon}</span>
              <b>{SERVICES[item.service].title}</b>
              <small>{SERVICES[item.service].via}</small>
              <span className="hw-pd__drop" aria-hidden="true">
                {index === current && <i />}
              </span>
            </div>
          ) : null,
        )}
        {STAGES.map((item, index) => (
          <div key={item.id} className="hw-pd__cell" style={{ gridColumn: index + 1 }}>
            <button
              type="button"
              className={["hw-pd__node", index === current ? "is-lit" : index < current ? "is-done" : "is-dim"].join(" ")}
              aria-pressed={index === current}
              aria-label={`Stage ${index + 1}: ${item.title}`}
              onClick={() => onPick(index)}
            >
              <small>{index + 1}</small>
              <span aria-hidden="true">{item.icon}</span>
              <b>{item.short}</b>
            </button>
            {index < STAGES.length - 1 && (
              <span className={index + 1 === current ? "hw-pd__wire is-active" : index < current ? "hw-pd__wire is-done" : "hw-pd__wire"} aria-hidden="true">
                {index + 1 === current && <i />}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="hw-pd__screen">
        <div className="hw-pd__screen-head">
          <p>
            <span>{current + 1}</span> {stage.title}
          </p>
          <button type="button" className="hw-pd__play" onClick={() => onPlay(!playing)}>
            {playing ? "❚❚ Pause" : "▶ Play"}
          </button>
        </div>
        <div className="hw-pd__scene" key={stage.id} aria-hidden="true">
          <Scene stage={stage} />
        </div>
        <div className="hw-pd__progress" aria-hidden="true">
          {playing && <i key={stage.id} style={{ animationDuration: `${STAGE_MS}ms` }} />}
        </div>
      </div>
    </div>
  );
}
