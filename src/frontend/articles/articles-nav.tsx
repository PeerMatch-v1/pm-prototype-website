"use client";

import { Suspense, useEffect, useRef } from "react";
import { AppNav } from "@/frontend/app-nav";
import { useExplorerAddress } from "./use-explorer-address";

/** The bar on top of the articles, with the search. */
export function ArticlesNav() {
  return (
    <AppNav current="/articles">
      <div className="ar-nav__search">
        <Suspense>
          <Search />
        </Suspense>
      </div>
    </AppNav>
  );
}

function Search() {
  const { filters, filter } = useExplorerAddress();
  const input = useRef<HTMLInputElement>(null);

  // Follows the address, except while the user is typing.
  useEffect(() => {
    if (input.current && input.current !== document.activeElement) input.current.value = filters.query;
  }, [filters.query]);

  return (
    <input
      ref={input}
      type="search"
      className="pm-input"
      aria-label="Search by title or author"
      placeholder="Search by title or author"
      defaultValue={filters.query}
      onChange={(event) => filter({ query: event.target.value }, { replace: true })}
    />
  );
}
