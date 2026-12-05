import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import { Account } from "@/frontend/account/account";
import "@/frontend/prototype-reviewers/prototype.css";
import "@/frontend/prototype-reviewers/color.css";
import "@/frontend/prototype-reviewers/why.css";
import { WhyPrototype } from "@/frontend/prototype-reviewers/why";

// PROTOTYPE, throw away. The chosen layout (A1, red to green), with the reasons for
// each reviewer below the map. Not served in production.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="pm ar-page pr-page pc-page pw-page">
      <header className="ar-nav pm-on-ink">
        <Link className="pm-brand" href="/">
          <Image src="/logo.jpeg" alt="" width={36} height={36} />
          PeerMatch
        </Link>
        <nav aria-label="Main">
          <Link href="/articles">Articles</Link>
          <Link href="/prototype/reviewers-why" aria-current="page">Reviewers</Link>
        </nav>
        <div className="ar-nav__account" style={{ marginLeft: "auto" }}>
          <Suspense><Account /></Suspense>
        </div>
      </header>
      <Suspense><WhyPrototype /></Suspense>
    </div>
  );
}
