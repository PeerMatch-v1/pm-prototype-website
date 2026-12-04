"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { Account } from "@/frontend/account/account";
import { useExplorerAddress } from "./use-explorer-address";

/** The bar on top of the articles, with the search. */
export function ArticlesNav() {
  return (
    <header className="ar-nav pm-on-ink">
      <Link className="pm-brand" href="/">
        <Image src="/logo.jpeg" alt="" width={36} height={36} />
        PeerMatch
      </Link>
      <nav aria-label="Main">
        <Link href="/articles" aria-current="page">
          Articles
        </Link>
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/#faq">FAQ</Link>
      </nav>
      <div className="ar-nav__search">
        <Suspense>
          <Search />
        </Suspense>
      </div>
      <div className="ar-nav__account">
        <Suspense>
          <Account />
        </Suspense>
      </div>
    </header>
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
