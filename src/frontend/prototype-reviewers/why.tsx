"use client";
// PROTOTYPE, throw away.
import { useRef, useState, type ReactNode } from "react";
import data from "./data.json";
import { ReviewerMap } from "./map";
import { percent, placeOf, positionOf, PREFER, recommend, submission, type Options, type Reviewer } from "./recommend";

/** From the strongest match to the weakest. */
const STEPS = [
  { from: 0.75, range: "75% or more", color: "#0B6B45", text: "#fff" },
  { from: 0.7, range: "70–75%", color: "#6DBB8A", text: "#0A1830" },
  { from: 0.65, range: "65–70%", color: "#FFD24A", text: "#0A1830" },
  { from: 0.6, range: "60–65%", color: "#EE7F2F", text: "#0A1830" },
  { from: 0, range: "Under 60%", color: "#B3261E", text: "#fff" },
];
const colorOf = (match: number) => STEPS.find((s) => match >= s.from)!;
const educationOf = (p: { education: string | null }) => p.education ?? "Not recorded";
const countries = new Intl.DisplayNames("en", { type: "region" });

const FILTERS = {
  Match: (r: Reviewer) => colorOf(r.match).range,
  Countries: (r: Reviewer) => (r.place?.country ? countries.of(r.place.country)! : "Unknown"),
  Education: educationOf,
};
type FilterKey = keyof typeof FILTERS;

function Match({ value }: { value: number }) {
  const { color, text } = colorOf(value);
  return <em className="pw-match" style={{ background: color, color: text }}>{percent(value)}</em>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="ar-section" open>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}

/** The text, with every word that starts with one of the terms marked. */
function Marked({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return text;
  const parts = text.split(new RegExp(`(?<!\\p{L})((?:${terms.join("|")})s?)(?!\\p{L})`, "giu"));
  return parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

/** Every article of the corpus by its match, with the reviewer's one pointed out. */
function Distribution({ match }: { match: number }) {
  const highest = Math.max(...data.distribution.map((d) => d.count));
  const own = Math.floor(match * 50) * 2;
  return (
    <figure className="pw-plot">
      <div>
        {data.distribution.map(({ from, count }) => (
          <span key={from} title={`${from}–${from + 2}%: ${count} articles`}>
            {from === own && <b>{percent(match)}</b>}
            <i style={{ height: `${(count / highest) * 100}%`, minHeight: count ? 3 : 0, background: from === own ? colorOf(match).color : undefined }} />
          </span>
        ))}
      </div>
      <p>{data.distribution.map(({ from }) => <span key={from}>{from % 10 === 0 && `${from}%`}</span>)}</p>
      <figcaption>How many articles have each match with your submission</figcaption>
    </figure>
  );
}

function Why({ reviewer, reviewers, options }: { reviewer: Reviewer; reviewers: Reviewer[]; options: Options }) {
  const { article } = reviewer;
  const place = data.articles.findIndex((a) => a.id === article.id) + 1;
  const ordinal = place === 1 ? "closest" : `${place}${["th", "st", "nd", "rd"][place % 10 > 3 || (place > 10 && place < 14) ? 0 : place % 10]} closest`;
  const others = data.articles.filter((a) => a.id !== article.id && a.authors.some((p) => p.id === reviewer.id));
  const column = (key: Options["prefer"]) => (key === options.prefer ? "is-used" : undefined);

  return (
    <>
      <section className="pw-reason">
        <div>
          <h3>Their article is the {ordinal} to yours</h3>
          <p>
            We compared the meaning of your title, abstract and keywords with {data.total} articles. “{article.title}” ({article.year}) matches{" "}
            {percent(article.match)}.
          </p>
        </div>
        <Distribution match={article.match} />
      </section>

      <section>
        <h3>{article.shared.length > 0 ? "What the two texts have in common" : "The texts share no distinctive terms"}</h3>
        {article.shared.length > 0 && (
          <p>Distinctive terms in both: {article.shared.map((t, i) => <span key={t}>{i > 0 && ", "}<mark>{t}</mark></span>)}</p>
        )}
        <div className="pw-texts">
          {[{ label: "Your submission", ...submission }, { label: `${reviewer.name}’s article`, ...article }].map((text) => (
            <article key={text.label}>
              <small>{text.label}</small>
              <h4><Marked text={text.title} terms={article.shared} /></h4>
              <p><Marked text={text.abstract ?? ""} terms={article.shared} /></p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h3>Chosen from the article’s {article.authors.length === 1 ? "only author" : `${article.authors.length} authors`}</h3>
        <p>You choose authors by {options.prefer}. When two are equal, the earlier author goes first.</p>
        <div className="pw-scroll">
          <table>
            <thead>
              <tr><th>Author</th><th className={column("position")}>Position</th><th className={column("education")}>Education</th><th className={column("citations")}>Citations</th><th /></tr>
            </thead>
            <tbody>
              {article.authors.map((p) => {
                const picked = reviewers.find((r) => r.id === p.id);
                return (
                  <tr key={p.id} className={p.id === reviewer.id ? "is-picked" : undefined}>
                    <td>{p.name}</td>
                    <td className={column("position")}>{positionOf(p)}</td>
                    <td className={column("education")}>{educationOf(p)}</td>
                    <td className={column("citations")}>{p.citations.toLocaleString("en")}</td>
                    <td>{picked && (picked.article.id === article.id ? "Recommended" : "Recommended for a closer article")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {others.length > 0 && (
        <section>
          <h3>They also wrote</h3>
          <ul className="pw-others">
            {others.map((a) => <li key={a.id}><Match value={a.match} />{a.title} ({a.year})</li>)}
          </ul>
        </section>
      )}
    </>
  );
}

export function WhyPrototype() {
  const [options, setOptions] = useState<Options>({ articles: 15, perArticle: 1, prefer: "position" });
  const [filter, setFilter] = useState<{ key: FilterKey; value: string }>();
  const [selected, setSelected] = useState<string>();
  const why = useRef<HTMLElement>(null);

  const reviewers = recommend(options);
  const found = filter ? reviewers.filter((r) => FILTERS[filter.key](r) === filter.value) : reviewers;
  const open = found.find((r) => r.id === selected) ?? found[0];
  const place = found.indexOf(open);

  function change(next: Partial<Options>) {
    setOptions({ ...options, ...next });
    setFilter(undefined);
  }

  function entries(key: FilterKey) {
    const values = reviewers.map(FILTERS[key]);
    const names = key === "Match" ? STEPS.map((s) => s.range).filter((r) => values.includes(r)) : [...new Set(values)];
    const counted = names.map((name) => ({ name, count: values.filter((v) => v === name).length }));
    return key === "Match" ? counted : counted.sort((a, b) => b.count - a.count);
  }

  return (
    <main>
      <div className="pw-top">
        <aside className="ar-filters is-shown" aria-label="Search and filters">
          <Section title="Your submission">
            <p className="pc-title">{submission.title}</p>
            <div className="pr-controls">
              <label>
                Articles
                <select className="pm-input" value={options.articles} onChange={(e) => change({ articles: Number(e.target.value) })}>
                  {[3, 5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <label>
                Reviewers per article
                <select className="pm-input" value={options.perArticle} onChange={(e) => change({ perArticle: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <label>
                Choose authors by
                <select className="pm-input" value={options.prefer} onChange={(e) => change({ prefer: e.target.value as Options["prefer"] })}>
                  {Object.entries(PREFER).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
          </Section>
          {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
            <Section key={key} title={key}>
              <div className="ar-bars">
                <ul>
                  {entries(key).map(({ name, count }) => {
                    const pressed = filter?.key === key && filter.value === name;
                    return (
                      <li key={name}>
                        <button type="button" aria-pressed={pressed} onClick={() => setFilter(pressed ? undefined : { key, value: name })}>
                          <span>{name}</span>
                          <span>{count}</span>
                          <i style={{ width: `${(count / reviewers.length) * 100}%` }} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Section>
          ))}
        </aside>

        <section className="ar-list" aria-label="Reviewers">
          <header>
            <b role="status">{found.length} {found.length === 1 ? "reviewer" : "reviewers"}</b>
            {filter && <button type="button" className="ar-link" onClick={() => setFilter(undefined)}>Clear filter</button>}
          </header>
          <ul>
            {found.map((r) => (
              <li key={r.id}>
                <button type="button" className="pc-row" aria-pressed={r === open} onClick={() => setSelected(r.id)}>
                  <Match value={r.match} />
                  <span className="pc-row__who"><b>{r.rank}. {r.name}</b>{placeOf(r)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="pc-panel">
          <ReviewerMap
            key={[...Object.values(options), filter?.value].join()}
            reviewers={found}
            selected={open?.id}
            onSelect={setSelected}
            colorOf={colorOf}
            inset={{ top: 70, right: 60, bottom: 170, left: 50 }}
          />
          <div className="pc-scale" aria-label="Match">
            {[...STEPS].reverse().map((s) => <span key={s.range} style={{ background: s.color, color: s.text }}>{s.range}</span>)}
          </div>
          <div className="pw-float">
            <div><b>{open.name}</b><small>{placeOf(open)}</small></div>
            <button type="button" className="pm-btn pm-btn--small" onClick={() => why.current?.scrollIntoView({ behavior: "smooth" })}>
              See why
            </button>
          </div>
        </div>
      </div>

      <section className="pw-why" ref={why} aria-label="Why this reviewer">
        <header>
          <Match value={open.match} />
          <h2>Why {open.name}?</h2>
          <button type="button" disabled={place === 0} onClick={() => setSelected(found[place - 1].id)}>Previous</button>
          <button type="button" disabled={place === found.length - 1} onClick={() => setSelected(found[place + 1].id)}>Next</button>
        </header>
        <Why reviewer={open} reviewers={reviewers} options={options} />
      </section>
    </main>
  );
}
