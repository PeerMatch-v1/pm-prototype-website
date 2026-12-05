"use client";
import { useMemo, useState } from "react";
import type { Article, Place } from "@/contract/articles";
import { FiltersInUse } from "./filter-sections";
import { spotsOf } from "./geo";
import { LoadFailed } from "./load-failed";
import type { Pair } from "./map-layout";
import { OpenArticle } from "./open-article";
import { countArticles } from "./text";
import { TopicBubbles } from "./topic-bubbles";
import { TopicNetwork } from "./topic-network";
import { TopicWorld } from "./topic-world";
import { allTopics, relatedTo, topicGraph } from "./topics";
import { useSimilarArticles } from "./use-articles";
import type { ExplorerAddress } from "./use-explorer-address";
import { ViewSwitch } from "./view-switch";

type Props = { articles: Article[]; found: Article[]; places: Place[]; address: ExplorerAddress };

/** The topics as bubbles beside the world where they are written, and below, how similar topics join. */
export function ArticleMap(props: Props) {
  const { result, retry } = useSimilarArticles();
  if (result.status === "loading")
    return (
      <p className="ar-none" role="status">
        Loading the map…
      </p>
    );
  if (result.status === "failed") return <LoadFailed what="The map" retry={retry} />;
  return <Atlas {...props} pairs={result.body.pairs} />;
}

function Atlas({ articles, found, places, address, pairs }: Props & { pairs: Pair[] }) {
  // A topic the pointer is on, in any of the three drawings, lights it up in all of them.
  const [hovered, setHovered] = useState<string>();
  const [hoveredSpot, setHoveredSpot] = useState<string>();
  const topics = useMemo(() => allTopics(articles), [articles]);
  const graph = useMemo(() => topicGraph(articles, pairs), [articles, pairs]);
  const spots = useMemo(() => spotsOf(articles, places), [articles, places]);
  const matching = useMemo(() => new Set(found.map(({ id }) => id)), [found]);
  const filtered = Object.values(address.filters).some(Boolean);

  const active = topics.find(({ id }) => id === (hovered ?? address.filters.topic));
  const related = active ? relatedTo(active.id, graph.edges) : [];
  const spot = spots.find(({ name }) => name === hoveredSpot);
  const spotTopics = useMemo(() => {
    if (!spot) return undefined;
    const theirs = new Set(spot.articleIds);
    return new Set(articles.filter(({ id }) => theirs.has(id)).map(({ topic }) => topic ?? ""));
  }, [spot, articles]);
  const pick = (topic: string) => address.filter({ topic: topic === address.filters.topic ? "" : topic });
  const open = articles.find(({ id }) => id === address.articleId);

  return (
    <div className="ar-atlas">
      <div className="ar-atlas__top">
        <TopicBubbles
          topics={topics}
          active={active}
          related={related}
          spotTopics={spotTopics}
          onHover={setHovered}
          onPick={pick}
        >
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
        </TopicBubbles>
        <TopicWorld
          spots={spots}
          found={found}
          matching={matching}
          filtered={filtered}
          address={address}
          active={active}
          related={related}
          onPickTopic={pick}
          onHoverSpot={setHoveredSpot}
        >
          {open && (
            <aside className="ar-map__reader" aria-label="Open article">
              <button type="button" className="pm-btn pm-btn--second pm-btn--small" onClick={address.close}>
                Close article
              </button>
              <OpenArticle key={open.id} article={open} articles={articles} found={found} address={address} />
            </aside>
          )}
        </TopicWorld>
      </div>
      <TopicNetwork graph={graph} active={active} onHover={setHovered} onPick={pick} />
    </div>
  );
}
