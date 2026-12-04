import { useMemo, useState } from "react";
import type { Article } from "@/contract/articles";
import { FiltersInUse } from "./filter-sections";
import { LoadFailed } from "./load-failed";
import { MapCanvas } from "./map-canvas";
import { labelTopics, placeArticles, type Pair } from "./map-layout";
import { OpenArticle } from "./open-article";
import { countArticles } from "./text";
import type { ExplorerAddress } from "./use-explorer-address";
import { useSimilarArticles } from "./use-articles";
import { ViewSwitch } from "./view-switch";

// The largest fields. More colors than these can't be told apart by color-blind readers.
const FIELDS = [
  { field: "Energy", color: "#257DE0" },
  { field: "Engineering", color: "#F47230" },
  { field: "Environmental Science", color: "#00B894" },
];
const OTHER = "#A3ABB9";

const colorOf = (article: Article) => FIELDS.find(({ field }) => field === article.field)?.color ?? OTHER;
const radiusOf = ({ citedByCount }: Article) => 4 + Math.min(14, Math.sqrt(citedByCount) * 0.7);

type Props = { articles: Article[]; found: Article[]; address: ExplorerAddress };

/** Every article at once, with similar ones close together. Filters fade the others. */
export function ArticleMap(props: Props) {
  const { result, retry } = useSimilarArticles();
  const { articles, found, address } = props;
  const open = articles.find(({ id }) => id === address.articleId);
  const filtered = Object.values(address.filters).some(Boolean);

  return (
    <div className="ar-map">
      {result.status === "loading" && (
        <p className="ar-none" role="status">
          Loading the map…
        </p>
      )}
      {result.status === "failed" && <LoadFailed what="The map" retry={retry} />}
      {result.status === "loaded" && <Drawing {...props} open={open} pairs={result.body.pairs} />}
      <section className="ar-legend" aria-label="About the map">
        <ViewSwitch address={address} />
        <p>
          <b role="status">
            {filtered && `${found.length.toLocaleString("en")} of `}
            {countArticles(articles.length)}
          </b>
          {filtered && (
            <button type="button" className="ar-link" onClick={address.clear}>
              Clear filters
            </button>
          )}
        </p>
        <FiltersInUse address={address} />
        <ul>
          {[...FIELDS, { field: "Other fields", color: OTHER }].map(({ field, color }) => (
            <li key={field}>
              <i style={{ background: color }} />
              {field}
            </li>
          ))}
        </ul>
        <small>Lines join articles with similar text. Larger circles are cited more.</small>
      </section>
      {open && (
        <aside className="ar-map__reader" aria-label="Open article">
          <button type="button" className="pm-btn pm-btn--second pm-btn--small" onClick={address.close}>
            Close article
          </button>
          <OpenArticle key={open.id} article={open} articles={articles} found={found} address={address} />
        </aside>
      )}
    </div>
  );
}

function Drawing({ articles, found, address, open, pairs }: Props & { open?: Article; pairs: Pair[] }) {
  const [hoveredId, setHoveredId] = useState<string>();
  const places = useMemo(() => placeArticles(articles, pairs), [articles, pairs]);
  const labels = useMemo(() => labelTopics(articles, places), [articles, places]);

  const hovered = articles.find(({ id }) => id === hoveredId);
  const activeId = hoveredId ?? open?.id;
  const matching = new Set(found);

  function line([first, second]: Pair) {
    const [from, to] = [places.get(first), places.get(second)];
    return from && to && <line key={`${first} ${second}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
  }

  return (
    <MapCanvas
      label={`Map of ${countArticles(articles.length)}. The list has the same articles as text.`}
      focus={open && places.get(open.id)}
      onHover={setHoveredId}
      onPick={address.open}
      tooltip={
        hovered && (
          <>
            <b>{hovered.title}</b>
            {hovered.publicationYear}, cited by {hovered.citedByCount.toLocaleString("en")}
          </>
        )
      }
    >
      <g>{pairs.map(line)}</g>
      <g className="is-active">{pairs.filter((pair) => activeId && pair.includes(activeId)).map(line)}</g>
      {articles.map((article) => {
        const { id } = article;
        const { x, y } = places.get(id)!;
        const state = id === activeId ? "is-active" : matching.has(article) ? undefined : "is-out";
        return (
          <circle
            key={id}
            data-id={id}
            cx={x}
            cy={y}
            r={radiusOf(article)}
            fill={colorOf(article)}
            className={state}
          />
        );
      })}
      {labels.map(({ topic, x, y }) => (
        <text key={topic} x={x} y={y}>
          {topic}
        </text>
      ))}
    </MapCanvas>
  );
}
