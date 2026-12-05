import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import "@/frontend/account/sign-in.css";
import { SignInWithGoogle } from "@/frontend/account/sign-in-with-google";

export const metadata: Metadata = { title: "Sign in" };

/** Reviewers from the landing page, around the card. */
const PEOPLE = ["okafor", "reyes", "raman", "sato", "brandt", "ferreira"];

function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link className={dark ? "pm-brand si-brand--dark" : "pm-brand"} href="/">
      <Image src="/logo.jpeg" alt="" width={36} height={36} />
      PeerMatch
    </Link>
  );
}

export default function SignInPage() {
  return (
    <div className="pm si-page">
      <header className="pm-on-ink">
        <Brand />
      </header>
      <main className="si-stage">
        {PEOPLE.map((name, place) => (
          <Image
            key={name}
            className="si-face"
            style={{ "--place": place } as React.CSSProperties}
            src={`/landing/people/${name}.webp`}
            alt=""
            width={72}
            height={72}
          />
        ))}
        <section className="si-card">
          <Brand dark />
          <h1>Find your next reviewer</h1>
          <p className="si-lede">Sign in to search the corpus for people who know your manuscript&apos;s topic.</p>
          <div className="si-google">
            <Suspense>
              <SignInWithGoogle look="pm-btn--second pm-btn--hard pm-btn--large" />
            </Suspense>
          </div>
          <p className="si-fine">New here? Signing in creates your account. We only use your name and email from Google.</p>
          <ul className="si-facts">
            <li>
              <b>3</b> steps
            </li>
            <li>
              <b>✓</b> co-authors left out
            </li>
            <li>
              <b>50</b> free submissions
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
