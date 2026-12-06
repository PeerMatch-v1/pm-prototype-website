"use client";

import { useCallback, useEffect, useState } from "react";
import { fileUrl } from "./github";
import { PipelineDiagram, STAGE_MS } from "./pipeline-diagram";
import { MODELS, SAMPLE_VECTOR, STAGES, type Sample } from "./pipeline";

/** The first numbers of the vector, then a strip of all of them. */
function VectorSample() {
  const shown = SAMPLE_VECTOR.slice(0, 6).map((value) => value.toFixed(3));
  return (
    <div className="hw-pipe__vector">
      <p className="hw-pipe__mono">
        [{shown.join(", ")}, …] <span>1536 numbers</span>
      </p>
      <div className="hw-pipe__bars" aria-hidden="true">
        {SAMPLE_VECTOR.slice(0, 96).map((value, index) => (
          <i key={index} style={{ height: `${50 + value * 480}%` }} className={value < 0 ? "is-negative" : undefined} />
        ))}
      </div>
    </div>
  );
}

function SampleView({ sample }: { sample: Sample }) {
  if (sample.kind === "text") {
    return (
      <pre className="hw-pipe__text">
        {sample.lines.map((line, index) => (
          <span key={index}>{line || " "}</span>
        ))}
      </pre>
    );
  }
  if (sample.kind === "vector") return <VectorSample />;
  return (
    <ul className="hw-pipe__rows">
      {sample.rows.map((row, index) => (
        <li key={index} className={row.out ? "is-out" : row.best ? "is-kept" : undefined}>
          <span>
            {row.label}
            {row.note && <small>{row.note}</small>}
          </span>
          {row.value && <b>{row.value}</b>}
        </li>
      ))}
    </ul>
  );
}

/** How a shortlist is made: the models first, then each stage with its code and what comes out of it. */
export function PipelineSection() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(false);
  const stage = STAGES[current];

  // Picking a stage by hand stops the play.
  const pick = (index: number) => {
    setPlaying(false);
    setCurrent(index);
  };

  // The diagram plays by itself the first time it is on screen, unless the reader asked for less motion.
  const onSeen = useCallback(() => {
    setSeen(true);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing || !seen) return;
    const timer = setTimeout(() => setCurrent((index) => (index + 1) % STAGES.length), STAGE_MS);
    return () => clearTimeout(timer);
  }, [playing, seen, current]);
  const caption = stage.sample.kind === "text" ? "the text that is embedded" : stage.sample.caption;

  return (
    <section className="hw-section" id="recommendation" aria-labelledby="hw-pipe-title">
      <div className="hw-section__head">
        <div>
          <p className="hw-kicker">Inside a recommendation</p>
          <h2 id="hw-pipe-title">From an abstract to a ranked shortlist</h2>
          <p className="hw-lede">
            The matching is one embedding model, one vector search and a few rules written in TypeScript. LangChain is
            the client, OpenRouter runs the models, and Postgres does the search.
          </p>
        </div>
      </div>

      <div className="hw-models">
        {MODELS.map((model) => (
          <article key={model.role} className="hw-model">
            <header>
              <small>{model.role} model</small>
              <span className={model.status === "In use" ? "hw-model__status is-live" : "hw-model__status"}>
                {model.status}
              </span>
            </header>
            <b>{model.name}</b>
            <p>{model.use}</p>
            <p className="hw-model__client">
              {model.client} · <code>{model.variable}</code>
            </p>
          </article>
        ))}
      </div>

      <PipelineDiagram current={current} playing={playing} onPick={pick} onPlay={setPlaying} onSeen={onSeen} />

      <ol className="hw-pipe__rail" aria-label="Stages">
        {STAGES.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={index === current}
              className={[index < current && "is-done", item.ai && "is-ai"].filter(Boolean).join(" ") || undefined}
              onClick={() => pick(index)}
            >
              <span className="hw-pipe__dot">{index + 1}</span>
              {item.short}
            </button>
          </li>
        ))}
      </ol>

      <div className="hw-pipe__stage" key={stage.id} aria-live="polite">
        <div className="hw-pipe__story">
          <p className="hw-kicker">
            Stage {current + 1} of {STAGES.length}
            {stage.ai && <span className="hw-pipe__ai">Calls a model</span>}
          </p>
          <h3>{stage.title}</h3>
          <p>{stage.text}</p>
          <p className="hw-tool__why">
            <b>Why</b> {stage.why}
          </p>
          <a href={fileUrl(stage.file)}>
            <code>{stage.file}</code> ↗
          </a>
          <div className="hw-pipe__nav">
            <button type="button" aria-label="Previous stage" disabled={current === 0} onClick={() => pick(current - 1)}>
              ←
            </button>
            <button
              type="button"
              aria-label="Next stage"
              disabled={current === STAGES.length - 1}
              onClick={() => pick(current + 1)}
            >
              →
            </button>
          </div>
        </div>
        <div className="hw-pipe__panel">
          <p className="hw-pipe__label">Code</p>
          <pre className="hw-pipe__code">
            <code>{stage.code}</code>
          </pre>
          <p className="hw-pipe__label">
            Made-up example · <span>{caption}</span>
          </p>
          <SampleView sample={stage.sample} />
        </div>
      </div>
    </section>
  );
}
