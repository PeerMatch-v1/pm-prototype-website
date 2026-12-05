"use client";
import dynamic from "next/dynamic";
import { useMemo, useState, type ReactNode } from "react";
import type { Article } from "@/contract/articles";
import type { Spot } from "./geo";
import type { Topic } from "./topics";
import type { ExplorerAddress } from "./use-explorer-address";
import type { State } from "./world-map";

// MapLibre only works in the browser.
const WorldMap = dynamic(() => import("./world-map"), { ssr: false });

const COUNTRY = new Intl.DisplayNames(["en"], { type: "region" });
function countryName(code: string) {
  try {
    return COUNTRY.of(code) ?? code;
  } catch {
    return code;
  }
}

type Props = {
  spots: Spot[];
  found: Article[];
  /** The ids of the articles the filters keep. */
  matching: Set<string>;
  filtered: boolean;
  address: ExplorerAddress;
  active?: Topic;
  related: { id: string; weight: number }[];
  onPickTopic: (topic: string) => void;
  onHoverSpot: (name?: string) => void;
  /** Drawn over the world, such as the open article. */
  children?: ReactNode;
};

/** Every institution on the world, with a glow where the active topic is written. */
export function TopicWorld({ spots, found, matching, filtered, address, active, related, onPickTopic, onHoverSpot, children }: Props) {
  const [picked, setPicked] = useState<string>();
  const ids = useMemo(() => new Set(active?.articles.map(({ id }) => id)), [active]);
  const inTopic = (spot: Spot) => spot.articleIds.filter((id) => ids.has(id)).length;
  const inFilter = (spot: Spot) => !filtered || spot.articleIds.some((id) => matching.has(id));
  const pickedSpot = spots.find(({ name }) => name === picked);

  return (
    <section className="ar-map" aria-label="World">
      <WorldMap
        spots={spots}
        heat={spots.map((spot) => ({ longitude: spot.longitude, latitude: spot.latitude, weight: active ? inTopic(spot) : 0 }))}
        heatColor={active?.color ?? "#5B6B85"}
        sizeOf={(spot) => (active ? Math.max(1, inTopic(spot)) : spot.articleIds.length)}
        stateOf={(spot): State => (!inFilter(spot) ? "dim" : !active ? "normal" : inTopic(spot) > 0 ? "lit" : "dim")}
        selected={picked}
        onHover={onHoverSpot}
        onPick={(name) => setPicked(name === picked ? undefined : name)}
        fitPadding={{ top: 80, bottom: 60, left: 60, right: 60 }}
      />
      {active && (
        <aside className="ar-map__summary">
          <TopicSummary topic={active} spots={spots} related={related} onPick={onPickTopic} />
        </aside>
      )}
      {pickedSpot && !address.articleId && (
        <InstitutionCard
          spot={pickedSpot}
          found={found}
          matching={matching}
          address={address}
          onClose={() => setPicked(undefined)}
        />
      )}
      {children}
    </section>
  );
}

/** What the topic is, where it is written, and what is near it. */
function TopicSummary({
  topic,
  spots,
  related,
  onPick,
}: {
  topic: Topic;
  spots: Spot[];
  related: { id: string; weight: number }[];
  onPick: (id: string) => void;
}) {
  const mine = new Set(topic.articles.map(({ id }) => id));
  const at = spots.filter(({ articleIds }) => articleIds.some((id) => mine.has(id)));
  const countries = [...Map.groupBy(at, ({ countryCode }) => countryCode ?? "")]
    .filter(([code]) => code)
    // An article written at two institutions of a country counts once.
    .map(([code, group]) => ({
      code,
      count: new Set(group.flatMap(({ articleIds }) => articleIds.filter((id) => mine.has(id)))).size,
    }))
    .sort((a, b) => b.count - a.count);
  const most = countries[0]?.count ?? 1;

  return (
    <div className="ar-summary" style={{ "--topic": topic.color } as React.CSSProperties}>
      <p className="ar-summary__name">{topic.id}</p>
      <p className="ar-summary__stats">
        <span>
          <b>{topic.articles.length}</b> articles
        </span>
        <span>
          <b>{at.length}</b> institutions
        </span>
        <span>
          <b>{countries.length}</b> countries
        </span>
      </p>
      <ul className="ar-summary__countries">
        {countries.slice(0, 4).map(({ code, count }) => (
          <li key={code}>
            <span>{countryName(code)}</span>
            <i style={{ width: `${(count / most) * 100}%` }} />
            <b>{count}</b>
          </li>
        ))}
      </ul>
      {related.length > 0 && (
        <>
          <p className="ar-summary__label">Related topics</p>
          <div className="ar-summary__related">
            {related.slice(0, 5).map(({ id }) => (
              <button key={id} type="button" onClick={() => onPick(id)}>
                {id}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** An institution, its place and its articles. */
function InstitutionCard({
  spot,
  found,
  matching,
  address,
  onClose,
}: {
  spot: Spot;
  found: Article[];
  matching: Set<string>;
  address: ExplorerAddress;
  onClose: () => void;
}) {
  const theirs = found.filter(({ id }) => spot.articleIds.includes(id));
  const place = [spot.city, spot.countryCode && countryName(spot.countryCode)].filter(Boolean).join(", ");
  const kept = spot.articleIds.filter((id) => matching.has(id)).length;
  return (
    <aside className="ar-place" aria-label="Institution">
      <header>
        <span>
          <b>{spot.name}</b>
          {place}
        </span>
        <button type="button" className="pm-btn pm-btn--second pm-btn--small" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="ar-place__stats">
        <span>
          <b>{spot.articleIds.length}</b> {spot.articleIds.length === 1 ? "article" : "articles"}
        </span>
        {kept !== spot.articleIds.length && (
          <span>
            <b>{kept}</b> match the filters
          </span>
        )}
        <button
          type="button"
          className="ar-link"
          data-kind="institution"
          onClick={() => address.filter({ institution: spot.name })}
        >
          Filter by this institution
        </button>
      </p>
      <h3>Articles</h3>
      <ul className="ar-place__articles">
        {theirs.slice(0, 12).map((article) => (
          <li key={article.id}>
            <button type="button" onClick={() => address.open(article.id)}>
              <b>{article.title}</b>
              <span>
                {article.publicationYear} · cited by {article.citedByCount.toLocaleString("en")}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {theirs.length > 12 && <small>and {theirs.length - 12} more</small>}
    </aside>
  );
}
