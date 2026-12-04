"use client";

import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { articlesRequest, type ArticlesResponse } from "@/contract/articles";
import { ArticleItem } from "./article-item";
import { useArticles } from "./use-articles";

function addressOf(query: string, page: number) {
  const search = new URLSearchParams();
  if (query) search.set("query", query);
  if (page > 1) search.set("page", String(page));
  return search.size > 0 ? `/articles?${search}` : "/articles";
}

export function Loading() {
  return (
    <p className="pm-empty" role="status">
      Loading articles…
    </p>
  );
}

export function ArticlesScreen() {
  const address = useSearchParams();
  // An invalid search or page in the address counts as none.
  const query = articlesRequest.shape.query.catch("").parse(address.get("query") ?? undefined);
  const page = articlesRequest.shape.page.catch(1).parse(address.get("page") ?? undefined);
  const { result, retry } = useArticles(query, page);

  return (
    <>
      <SearchForm query={query} />
      {result.status === "loading" && <Loading />}
      {result.status === "failed" && (
        <div className="pm-empty" role="alert">
          <p className="pm-strong">The articles couldn&apos;t be loaded.</p>
          <button type="button" className="pm-btn" onClick={retry}>
            Try again
          </button>
        </div>
      )}
      {result.status === "loaded" && <Results query={query} data={result.data} />}
    </>
  );
}

function SearchForm({ query }: { query: string }) {
  const input = useRef<HTMLInputElement>(null);

  // Follows the address when the user goes back or forward.
  useEffect(() => {
    if (input.current) input.current.value = query;
  }, [query]);

  return (
    <Form action="/articles" role="search" className="pm-field">
      <label htmlFor="query">Search by title or author</label>
      <div className="flex gap-2">
        <input ref={input} id="query" name="query" type="search" className="pm-input" defaultValue={query} />
        <button type="submit" className="pm-btn">
          Search
        </button>
      </div>
    </Form>
  );
}

function Results({ query, data }: { query: string; data: ArticlesResponse }) {
  const { articles, page, pageSize, total } = data;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  if (total === 0) {
    return (
      <div className="pm-empty" role="status">
        <p className="pm-strong">{query ? `No articles match “${query}”.` : "There are no articles yet."}</p>
        {query && <Link href="/articles">See all articles</Link>}
      </div>
    );
  }

  return (
    <>
      <p role="status">
        {total.toLocaleString("en")} {total === 1 ? "article" : "articles"}
        {query && ` matching “${query}”`}
      </p>
      {articles.length > 0 ? (
        <ul className="pm-list">
          {articles.map((article) => (
            <ArticleItem key={article.id} article={article} />
          ))}
        </ul>
      ) : (
        <div className="pm-empty">
          <p className="pm-strong">There is no page {page}.</p>
          <Link href={addressOf(query, lastPage)}>Go to the last page</Link>
        </div>
      )}
      {articles.length > 0 && lastPage > 1 && (
        <nav className="flex items-center justify-center gap-4" aria-label="Pages">
          {page > 1 && (
            <Link className="pm-btn pm-btn--second" href={addressOf(query, page - 1)}>
              Previous
            </Link>
          )}
          <span>
            Page {page} of {lastPage}
          </span>
          {page < lastPage && (
            <Link className="pm-btn pm-btn--second" href={addressOf(query, page + 1)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
