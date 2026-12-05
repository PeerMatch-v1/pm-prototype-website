"use client";
// PROTOTYPE, throw away.
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ReviewerMap } from "./map";
import { percent, placeOf, positionOf, PREFER, recommend, submission, type Options, type Reviewer } from "./recommend";

const INK = "#0A1830";
const FROM = [0, 0.6, 0.65, 0.7, 0.75];
const RANGES = ["Under 60%", "60–65%", "65–70%", "70–75%", "75% or more"];
/** From the weakest match to the strongest. */
const SCALES = {
  heat: { name: "Cold to hot", colors: ["#2C66C9", "#27A5B5", "#F5C434", "#EE7F2F", "#CC2F2B"], texts: ["#fff", INK, INK, INK, "#fff"] },
  traffic: { name: "Red to green", colors: ["#C2352C", "#EC7E34", "#F6C83A", "#8CC152", "#17804A"], texts: ["#fff", INK, INK, INK, "#fff"] },
  sunset: { name: "Articles palette", colors: ["#43358F", "#8F3D96", "#C8446A", "#F08A3E", "#FFC83D"], texts: ["#fff", "#fff", "#fff", INK, INK] },
};
type ScaleKey = keyof typeof SCALES;
const SCALE_KEYS = Object.keys(SCALES) as ScaleKey[];

type Step = { color: string; text: string; range: string; index: number };
type Props = {
  reviewers: Reviewer[];
  person?: Reviewer;
  select: (id: string) => void;
  options: ReactNode;
  mapKey: string;
  steps: Step[];
  colorOf: (match: number) => Step;
};

const facts = (r: Reviewer) => [
  ["Position", positionOf(r)],
  ["Education", r.education ?? "Not recorded"],
  ["Citations", r.citations.toLocaleString("en")],
];

function Scale({ steps }: { steps: Step[] }) {
  return (
    <div className="pc-scale" aria-label="Match">
      {steps.map((s) => <span key={s.range} style={{ background: s.color, color: s.text }}>{s.range}</span>)}
    </div>
  );
}

function Section({ kind, title, icon, children }: { kind: string; title: string; icon: string; children: ReactNode }) {
  return (
    <details className="ar-section" data-kind={kind} open>
      <summary>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={icon} /></svg>
        {title}
      </summary>
      <div>{children}</div>
    </details>
  );
}
const ICONS = {
  options: "M4 7h16M4 17h16M8 4v6M16 14v6",
  match: "M12 3l2.7 5.8 6.3.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z",
  place: "M12 21c4-5 6-8 6-11a6 6 0 1 0-12 0c0 3 2 6 6 11M12 10h.01",
  education: "M2 9l10-5 10 5-10 5zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500",
};

function count(values: string[]) {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}
const countries = new Intl.DisplayNames("en", { type: "region" });
const countryOf = (r: Reviewer) => (r.place?.country ? countries.of(r.place.country)! : "Unknown");
const educationOf = (r: Reviewer) => r.education ?? "Not recorded";

/** A1: the articles page itself, with reviewers in place of articles. Its sections filter. */
function Explorer({ reviewers, person, select, options, mapKey, steps, colorOf }: Props) {
  const [filter, setFilter] = useState<{ kind: string; value: string }>();
  const valueOf: Record<string, (r: Reviewer) => string> = {
    match: (r) => colorOf(r.match).range,
    country: countryOf,
    education: educationOf,
  };
  const found = filter ? reviewers.filter((r) => valueOf[filter.kind](r) === filter.value) : reviewers;
  const open = found.find((r) => r.id === person?.id) ?? found[0];

  const bars = (kind: string, entries: [string, number][], color?: (value: string) => string) => {
    const highest = Math.max(1, ...entries.map(([, n]) => n));
    return (
      <div className="ar-bars">
        <ul>
          {entries.map(([value, n]) => {
            const pressed = filter?.kind === kind && filter.value === value;
            return (
              <li key={value}>
                <button type="button" aria-pressed={pressed} onClick={() => setFilter(pressed ? undefined : { kind, value })}>
                  <span>{value}</span>
                  <span>{n}</span>
                  <i style={{ width: `${(n / highest) * 100}%`, background: color?.(value) }} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div className="ar-explorer">
      <aside className="ar-filters is-shown" aria-label="Filters">
        <Section kind="year" title="Search" icon={ICONS.options}>{options}</Section>
        <Section kind="topic" title="Match" icon={ICONS.match}>
          {bars(
            "match",
            [...steps].reverse().map((s) => [s.range, reviewers.filter((r) => colorOf(r.match) === s).length]),
            (range) => steps.find((s) => s.range === range)!.color,
          )}
        </Section>
        <Section kind="institution" title="Countries" icon={ICONS.place}>{bars("country", count(reviewers.map(countryOf)))}</Section>
        <Section kind="author" title="Education" icon={ICONS.education}>{bars("education", count(reviewers.map(educationOf)))}</Section>
      </aside>
      <section className="ar-list" aria-label="Reviewers">
        <header>
          <b role="status">{found.length} reviewers</b>
          {filter && <button type="button" className="ar-link" onClick={() => setFilter(undefined)}>Clear filter</button>}
        </header>
        <ul>
          {found.map((r) => {
            const step = colorOf(r.match);
            return (
              <li key={r.id}>
                <button type="button" className="pc-row" aria-pressed={r === open} onClick={() => select(r.id)}>
                  <em style={{ background: step.color, color: step.text }}>{percent(r.match)}</em>
                  <span className="pc-row__who"><b>{r.name}</b>{placeOf(r)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="pc-reader">
        <div className="pc-panel"><ReviewerMap key={mapKey + filter?.value} reviewers={found} selected={open?.id} onSelect={select} colorOf={colorOf} /></div>
        {open && (
          <article className="ar-article">
            <h2>{open.name}</h2>
            <p>{placeOf(open)}</p>
            <dl>{facts(open).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <p>
              <b>{percent(open.match)} match</b> with “{submission.title}”, because of their article “{open.article.title}” ({open.article.year}).
            </p>
          </article>
        )}
      </div>
    </div>
  );
}

/** A2: the match is a block of color that leads every row. */
function Blocks({ reviewers, person, select, options, mapKey, steps, colorOf }: Props) {
  return (
    <div className="pc-blocks">
      <div className="pc-blocks__left">
        <Section kind="year" title="Your submission" icon="M6 3h9l4 4v14H6zM9 12h7M9 16h7">
          <p className="pc-title">{submission.title}</p>
          {options}
        </Section>
        <ol>
          {reviewers.map((r) => {
            const step = colorOf(r.match);
            return (
              <li key={r.id}>
                <button type="button" aria-pressed={r === person} onClick={() => select(r.id)}>
                  <em style={{ background: step.color, color: step.text }}>{percent(r.match)}<small>#{r.rank}</small></em>
                  <span><b>{r.name}</b><small>{placeOf(r)}</small><small className="pc-why">{r.article.title}</small></span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="pc-panel">
        <ReviewerMap key={mapKey} reviewers={reviewers} selected={person?.id} onSelect={select} colorOf={colorOf} inset={{ top: 70, right: 60, bottom: 220, left: 60 }} />
        <Scale steps={steps} />
        {person && (
          <div className="pc-float" style={{ borderColor: colorOf(person.match).color }}>
            <h2 className="pm-h3">{person.name}</h2>
            <dl>{facts(person).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        )}
      </div>
    </div>
  );
}

/** A3: every reviewer is a card painted in the color of the match. */
function Cards({ reviewers, person, select, options, mapKey, steps, colorOf }: Props) {
  return (
    <div className="pc-cards">
      <section>
        <header><h1>{submission.title}</h1>{options}</header>
        <ol>
          {reviewers.map((r) => {
            const step = colorOf(r.match);
            return (
              <li key={r.id}>
                <button type="button" aria-pressed={r === person} onClick={() => select(r.id)} style={{ background: step.color, color: step.text }}>
                  <strong>{percent(r.match)}</strong>
                  <b>{r.name}</b>
                  <span>{placeOf(r)}</span>
                  {r === person && <span>{facts(r).map(([k, v]) => `${k}: ${v}`).join(" · ")}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <div className="pc-panel">
        <ReviewerMap key={mapKey} reviewers={reviewers} selected={person?.id} onSelect={select} colorOf={colorOf} />
        <Scale steps={steps} />
      </div>
    </div>
  );
}

const VARIANTS = {
  A1: { name: "Explorer", Variant: Explorer },
  A2: { name: "Color blocks", Variant: Blocks },
  A3: { name: "Painted cards", Variant: Cards },
};
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

function write(name: string, value: string) {
  const next = new URLSearchParams(window.location.search);
  next.set(name, value);
  window.history.replaceState(null, "", `?${next}`);
}
const go = (from: Key, by: number) => write("variant", KEYS[(KEYS.indexOf(from) + by + KEYS.length) % KEYS.length]);

export function ColorPrototype() {
  const address = useSearchParams();
  const askedVariant = address.get("variant") as Key;
  const askedScale = address.get("colors") as ScaleKey;
  const current = KEYS.includes(askedVariant) ? askedVariant : "A1";
  const scale = SCALE_KEYS.includes(askedScale) ? askedScale : "heat";
  const [options, setOptions] = useState<Options>({ articles: 15, perArticle: 1, prefer: "position" });
  const [selected, setSelected] = useState<string>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(current, -1);
      if (e.key === "ArrowRight") go(current, 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [current]);

  const reviewers = recommend(options);
  const steps = RANGES.map((range, index) => ({ range, index, color: SCALES[scale].colors[index], text: SCALES[scale].texts[index] }));
  const pick = (label: string, key: keyof Options, choices: [string | number, string | number][]) => (
    <label>
      {label}
      <select
        className="pm-input"
        value={options[key]}
        onChange={(e) => setOptions({ ...options, [key]: key === "prefer" ? e.target.value : Number(e.target.value) })}
      >
        {choices.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );

  const { name, Variant } = VARIANTS[current];
  return (
    <>
      <main>
        <Variant
          reviewers={reviewers}
          person={reviewers.find((r) => r.id === selected) ?? reviewers[0]}
          select={setSelected}
          mapKey={Object.values(options).join()}
          steps={steps}
          colorOf={(match) => steps.findLast((s) => match >= FROM[s.index])!}
          options={
            <div className="pr-controls">
              {pick("Articles", "articles", [3, 5, 10, 15, 20].map((n) => [n, n]))}
              {pick("Reviewers per article", "perArticle", [1, 2, 3, 4, 5].map((n) => [n, n]))}
              {pick("Choose authors by", "prefer", Object.entries(PREFER).map(([key, { label }]) => [key, label]))}
            </div>
          }
        />
      </main>
      <div className="pr-switcher">
        <button type="button" aria-label="Previous layout" onClick={() => go(current, -1)}>←</button>
        <span>{current} ({name})</span>
        <button type="button" aria-label="Next layout" onClick={() => go(current, 1)}>→</button>
        {SCALE_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className="pc-swatch"
            title={SCALES[key].name}
            aria-label={`Colors: ${SCALES[key].name}`}
            aria-pressed={key === scale}
            style={{ background: `linear-gradient(90deg, ${SCALES[key].colors.join()})` }}
            onClick={() => write("colors", key)}
          />
        ))}
      </div>
    </>
  );
}
