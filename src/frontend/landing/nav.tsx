"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { SignInBadge } from "./sign-in-badge";

const LINKS = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Surveys", href: "/surveys" },
  { label: "Solutions", href: "#solutions" },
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

function onScroll(update: () => void) {
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
}

/** The link to the section being read: the last one that reached the upper part of the window. */
function currentHref() {
  return LINKS.findLast(({ href }) => {
    if (!href.startsWith("#")) return false;
    const section = document.querySelector(href);
    return section && section.getBoundingClientRect().top < window.innerHeight * 0.4;
  })?.href;
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const current = useSyncExternalStore(onScroll, currentHref, () => undefined);
  const close = () => setOpen(false);

  return (
    <header
      className={open ? "lp-nav is-open" : "lp-nav"}
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <div className="lp-nav__in">
        <Brand onClick={close} />
        <nav className="lp-nav__links" aria-label="Main">
          {LINKS.map(({ label, href }) => (
            <a key={label} href={href} aria-current={href === current ? "location" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <SignInBadge onClick={close} />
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
          <a
            key={label}
            href={href}
            aria-current={href === current ? "location" : undefined}
            onClick={close}
          >
            {label}
          </a>
        ))}
      </div>
    </header>
  );
}
