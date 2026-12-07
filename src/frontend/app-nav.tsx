import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Account } from "@/frontend/account/account";

const PAGES = [
  { href: "/articles", name: "Articles" },
  { href: "/submissions", name: "Submissions" },
  { href: "/submissions/new", name: "New submission" },
  { href: "/surveys", name: "Surveys" },
];

/** The bar on top of the app's pages. */
export function AppNav({ current, children }: { current?: string; children?: ReactNode }) {
  return (
    <header className="ar-nav pm-on-ink">
      <Link className="pm-brand" href="/">
        <Image src="/logo.jpeg" alt="" width={36} height={36} />
        PeerMatch
      </Link>
      <nav aria-label="Main">
        {PAGES.map(({ href, name }) => (
          <Link key={href} href={href} aria-current={href === current ? "page" : undefined}>
            {name}
          </Link>
        ))}
        <Link
          className="ar-nav__about"
          href="/how-it-works"
          aria-current={current === "/how-it-works" ? "page" : undefined}
        >
          How it works
        </Link>
        <Link className="ar-nav__about" href="/#faq">
          FAQ
        </Link>
      </nav>
      {children}
      <div className="ar-nav__account">
        <Suspense>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}
