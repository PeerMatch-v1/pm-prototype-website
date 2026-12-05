"use client";
// PROTOTYPE, throw away. Each variant is free to ignore the others' structure.
import type { ReactNode } from "react";
import { ReviewerMap } from "./map";
import { percent, placeOf, positionOf, STEPS, stepOf, submission, type Article, type Reviewer } from "./recommend";

export type VariantProps = {
  reviewers: Reviewer[];
  selected?: string;
  select: (id: string) => void;
  controls: ReactNode;
  mapKey: string;
};

function Match({ value }: { value: number }) {
  const { color, text } = stepOf(value);
  return <span className="pr-match" style={{ background: color, color: text }}>{percent(value)}</span>;
}

function Legend() {
  return (
    <ul className="pr-legend" aria-label="Match">
      {[...STEPS].reverse().map((s) => (
        <li key={s.label}><i style={{ background: s.color }} />{s.label}</li>
      ))}
    </ul>
  );
}

const facts = (r: Reviewer) =>
  [positionOf(r), r.education ?? "Education not recorded", `${r.citations.toLocaleString("en")} citations`].join(" · ");

/** A: a ranked list beside the map. */
export function VariantA({ reviewers, selected, select, controls, mapKey }: VariantProps) {
  return (
    <main className="pr-a">
      <section>
        <header>
          <small className="pm-small">Reviewers for</small>
          <h1 className="pm-h3">{submission.title}</h1>
          {controls}
        </header>
        <ol>
          {reviewers.map((r) => (
            <li key={r.id}>
              <button type="button" aria-pressed={r.id === selected} onClick={() => select(r.id)}>
                <span className="pr-rank">{r.rank}</span>
                <span>
                  <b>{r.name}</b>
                  <small>{placeOf(r)}</small>
                  <small>Wrote “{r.article.title}”</small>
                  {r.id === selected && <small className="pr-facts">{facts(r)}</small>}
                </span>
                <Match value={r.match} />
              </button>
            </li>
          ))}
        </ol>
      </section>
      <div className="pr-a__map">
        <ReviewerMap key={mapKey} reviewers={reviewers} selected={selected} onSelect={select} />
        <Legend />
      </div>
    </main>
  );
}

/** B: the map is the screen, and reviewers are cards along its bottom. */
export function VariantB({ reviewers, selected, select, controls, mapKey }: VariantProps) {
  return (
    <main className="pr-b">
      <ReviewerMap
        key={mapKey}
        reviewers={reviewers}
        selected={selected}
        onSelect={(id) => {
          select(id);
          document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }}
        inset={{ top: 40, right: 70, bottom: 290, left: 420 }}
      />
      <section className="pr-b__panel">
        <h1 className="pm-strong">{submission.title}</h1>
        {controls}
        <Legend />
      </section>
      <ol className="pr-b__cards">
        {reviewers.map((r) => (
          <li key={r.id} id={`card-${r.id}`}>
            <button type="button" aria-pressed={r.id === selected} onClick={() => select(r.id)}>
              <span className="pr-b__top"><span className="pr-rank">{r.rank}</span><Match value={r.match} /></span>
              <b>{r.name}</b>
              <small>{placeOf(r)}</small>
              <small>{facts(r)}</small>
            </button>
          </li>
        ))}
      </ol>
    </main>
  );
}

/** C: the closest articles lead, and each explains the people recommended from it. */
export function VariantC({ reviewers, selected, select, controls, mapKey }: VariantProps) {
  const articles = [...new Map<string, Article>(reviewers.map((r) => [r.article.id, r.article])).values()];
  return (
    <main className="pr-c">
      <header>
        <h1 className="pm-h2">{submission.title}</h1>
        {controls}
      </header>
      <div className="pr-c__body">
        <ol>
          {articles.map((a) => (
            <li key={a.id}>
              <div className="pr-c__match">
                <strong>{percent(a.match)}</strong>
                <i><i style={{ width: percent(a.match), background: stepOf(a.match).color }} /></i>
              </div>
              <div>
                <h2>{a.title}</h2>
                <p className="pm-small">{a.year} · cited by {a.citedBy}</p>
                <div className="pr-c__people">
                  {reviewers.filter((r) => r.article.id === a.id).map((r) => (
                    <button key={r.id} type="button" aria-pressed={r.id === selected} onClick={() => select(r.id)}>
                      <b>{r.rank}. {r.name}</b>
                      <small>{placeOf(r)}</small>
                      <small>{facts(r)}</small>
                    </button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <aside>
          <ReviewerMap key={mapKey} reviewers={reviewers} selected={selected} onSelect={select} />
          <Legend />
        </aside>
      </div>
    </main>
  );
}

/** D: the submission is in the middle, and closer reviewers stand closer to it. */
export function VariantD({ reviewers, selected, select, controls, mapKey }: VariantProps) {
  const radius = (match: number) => 70 + ((0.85 - match) / 0.3) * 200;
  const person = reviewers.find((r) => r.id === selected) ?? reviewers[0];
  return (
    <main className="pr-d">
      <section>
        <header>
          <h1 className="pm-h3">{submission.title}</h1>
          {controls}
        </header>
        <svg viewBox="-300 -290 600 580" role="group" aria-label="Reviewers by how close their article is to the submission">
          {[0.8, 0.7, 0.6].map((m) => (
            <g key={m}>
              <circle r={radius(m)} className="pr-ring" />
              <text y={-radius(m) - 5} className="pr-ring__label">{percent(m)}</text>
            </g>
          ))}
          <circle r="40" className="pr-core" />
          <text y="4" className="pr-core__label">Submission</text>
          {reviewers.map((r) => {
            const angle = r.rank * 2.39996 - 0.9; // Golden angle: neighbors in rank stand apart.
            const at = `translate(${radius(r.match) * Math.cos(angle)} ${radius(r.match) * Math.sin(angle)})`;
            const step = stepOf(r.match);
            return (
              <g
                key={r.id}
                transform={at}
                className="pr-dot"
                role="button"
                tabIndex={0}
                aria-pressed={r.id === person?.id}
                aria-label={`${r.name}, ${percent(r.match)} match`}
                onClick={() => select(r.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), select(r.id))}
              >
                <title>{`${r.name} · ${percent(r.match)}`}</title>
                <circle r={14} fill={step.color} />
                <text y="4" fill={step.text}>{r.rank}</text>
              </g>
            );
          })}
        </svg>
      </section>
      <aside>
        {person && (
          <div className="pr-d__person">
            <Match value={person.match} />
            <h2 className="pm-h3">{person.name}</h2>
            <p>{placeOf(person)}</p>
            <p className="pm-small">{facts(person)}</p>
            <p className="pm-small">Wrote “{person.article.title}” ({person.article.year})</p>
          </div>
        )}
        <ReviewerMap key={mapKey} reviewers={reviewers} selected={person?.id} onSelect={select} />
        <ol>
          {reviewers.map((r) => (
            <li key={r.id}>
              <button type="button" aria-pressed={r.id === person?.id} onClick={() => select(r.id)}>
                <span>{r.rank}</span><b>{r.name}</b><Match value={r.match} />
              </button>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}
