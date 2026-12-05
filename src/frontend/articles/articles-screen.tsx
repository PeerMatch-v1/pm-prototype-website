"use client";

import { useState } from "react";
import type { Article, Place } from "@/contract/articles";
import { ArticleList } from "./article-list";
import { ArticleMap } from "./article-map";
import { explore } from "./explore";
import { FilterSections } from "./filter-sections";
import { LoadFailed } from "./load-failed";
import { OpenArticle } from "./open-article";
import { useArticles } from "./use-articles";
import { useExplorerAddress } from "./use-explorer-address";
import { ViewSwitch } from "./view-switch";

export function Loading() {
  return (
    <p className="ar-none" role="status">
      Loading articles…
    </p>
  );
}

export function ArticlesScreen() {
  const { result, retry } = useArticles();

  if (result.status === "loading") return <Loading />;
  if (result.status === "failed") return <LoadFailed what="The articles" retry={retry} />;
  return <Explorer articles={result.body.articles} places={result.body.places} />;
}

/** The map, or the filters, the list and the open article side by side when there is room. */
function Explorer({ articles, places }: { articles: Article[]; places: Place[] }) {
  const address = useExplorerAddress();
  const [filtersShown, setFiltersShown] = useState(false);
  const exploration = explore(articles, address.filters, address.order);
  const { found } = exploration;

  const picked = articles.find(({ id }) => id === address.articleId);
  const open = picked ?? found[0];

  if (address.view === "map") return <ArticleMap articles={articles} found={found} places={places} address={address} />;

  return (
    <div className="ar-explorer">
      {/* Only phones hide the filters. */}
      <button
        type="button"
        className="ar-toggle pm-btn pm-btn--second"
        aria-expanded={filtersShown}
        onClick={() => setFiltersShown(!filtersShown)}
      >
        {filtersShown ? "Hide filters" : "Show filters"}
      </button>
      <aside className={filtersShown ? "ar-filters is-shown" : "ar-filters"} aria-label="Filters">
        <ViewSwitch address={address} />
        <FilterSections exploration={exploration} address={address} />
      </aside>
      <ArticleList found={found} open={open} address={address} />
      {open && (
        // Without room for both, a picked article covers the list.
        <div key={open.id} className={picked ? "ar-reader is-picked" : "ar-reader"}>
          <OpenArticle article={open} articles={articles} found={found} address={address} />
        </div>
      )}
    </div>
  );
}
