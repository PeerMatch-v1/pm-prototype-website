"use client";

import { useState } from "react";
import type { Article } from "@/contract/articles";
import { ArticleList } from "./article-list";
import { explore } from "./explore";
import { FilterSections } from "./filter-sections";
import { OpenArticle } from "./open-article";
import { useArticles } from "./use-articles";
import { useExplorerAddress } from "./use-explorer-address";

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
  if (result.status === "failed") {
    return (
      <div className="ar-none" role="alert">
        <p className="pm-strong">The articles couldn&apos;t be loaded.</p>
        <button type="button" className="pm-btn" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }
  return <Explorer articles={result.articles} />;
}

/** The filters, the list and the open article, side by side when there is room. */
function Explorer({ articles }: { articles: Article[] }) {
  const address = useExplorerAddress();
  const [filtersShown, setFiltersShown] = useState(false);
  const exploration = explore(articles, address.filters, address.order);
  const { found } = exploration;

  const picked = articles.find(({ id }) => id === address.articleId);
  const open = picked ?? found[0];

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
