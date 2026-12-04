"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const LINKS = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Solutions", href: "#solutions" },
  { label: "Pricing" },
  { label: "FAQ", href: "#faq" },
];

/** The logo, which goes back to the hero: browsers read #top as the top of the page. */
export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <a className="lp-brand" href="#top" onClick={onClick}>
      <span className="lp-logo">
        <Image src="/logo.jpeg" alt="" width={32} height={32} />
      </span>
      PeerMatch
    </a>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header
      className={open ? "lp-nav is-open" : "lp-nav"}
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <div className="lp-nav__in">
        <Brand onClick={close} />
        <nav className="lp-nav__links" aria-label="Main">
          {LINKS.map(({ label, href }, i) => (
            <a key={label} href={href} className={i === 0 ? "is-here" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className="lp-nav__actions">
          <Link href="/sign-in" className="lp-nav__signin">
            Sign in
          </Link>
        </div>
        <button
          className="lp-burger"
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="phone-menu"
          onClick={() => setOpen(!open)}
        >
          <i />
          <i />
          <i />
        </button>
      </div>
      <div className="lp-sheet" id="phone-menu">
        {LINKS.map(({ label, href }) => (
          <a key={label} href={href} onClick={href ? close : undefined}>
            {label}
          </a>
        ))}
        <div className="lp-sheet__actions">
          <Link href="/sign-in" className="lp-btn lp-btn--outline" onClick={close}>
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}
