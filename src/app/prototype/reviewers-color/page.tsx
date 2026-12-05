import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import { Account } from "@/frontend/account/account";
import "@/frontend/prototype-reviewers/prototype.css";
import "@/frontend/prototype-reviewers/color.css";
import { ColorPrototype } from "@/frontend/prototype-reviewers/color";

// PROTOTYPE, throw away. Layout A of /prototype/reviewers in the style of the
// articles page: ?variant=A1..A3 and &colors=heat|traffic|sunset. Not served in production.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="pm ar-page pr-page pc-page">
      <header className="ar-nav pm-on-ink">
        <Link className="pm-brand" href="/">
          <Image src="/logo.jpeg" alt="" width={36} height={36} />
          PeerMatch
        </Link>
        <nav aria-label="Main">
          <Link href="/articles">Articles</Link>
          <Link href="/prototype/reviewers-color" aria-current="page">Reviewers</Link>
        </nav>
        <div className="ar-nav__account" style={{ marginLeft: "auto" }}>
          <Suspense><Account /></Suspense>
        </div>
      </header>
      <Suspense><ColorPrototype /></Suspense>
    </div>
  );
}
