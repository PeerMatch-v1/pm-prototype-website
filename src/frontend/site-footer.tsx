import Image from "next/image";
import Link from "next/link";
import "./site-footer.css";

const EMAIL = "contact@peermatch.com.br";

const COLUMNS = [
  {
    title: "Use PeerMatch",
    links: [
      { label: "Browse articles", href: "/articles" },
      { label: "Your submissions", href: "/submissions" },
      { label: "New submission", href: "/submissions/new" },
      { label: "Ask the corpus", href: "/surveys" },
      { label: "Sign in", href: "/sign-in" },
    ],
  },
  {
    title: "Product",
    links: [
      { label: "Expertise matching", href: "/#expertise-matching" },
      { label: "Conflict checks", href: "/#conflict-checks" },
      { label: "Workload balance", href: "/#workload" },
      { label: "The corpus", href: "/#corpus" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "Who it's for", href: "/#solutions" },
      { label: "FAQ", href: "/#faq" },
      { label: "Contact", href: "/#contact" },
    ],
  },
];

/** The footer of every page: a call to action, where to go next, and how to reach us. */
export function SiteFooter() {
  return (
    <footer className="pm pm-footer">
      <div className="pm-footer__cta">
        <div>
          <h2>
            Your next reviewer is <mark>one manuscript</mark> away.
          </h2>
          <p>Paste a title and an abstract. Get a ranked shortlist, with the reasons behind every name.</p>
        </div>
        <div className="pm-footer__actions">
          <Link className="pm-btn pm-btn--large pm-btn--hard" href="/submissions/new">
            Find reviewers
          </Link>
          <Link className="pm-btn pm-btn--large pm-footer__ghost" href="/articles">
            Browse articles
          </Link>
        </div>
      </div>
      <div className="pm-footer__main">
        <div className="pm-footer__about">
          <Link className="pm-brand" href="/">
            <Image src="/logo.jpeg" alt="" width={36} height={36} />
            PeerMatch
          </Link>
          <p>Reviewer suggestions from what researchers actually published, with conflicts checked before you invite.</p>
          <a className="pm-footer__help" href={`mailto:${EMAIL}`}>
            <small>Questions, or something broke?</small>
            {EMAIL}
          </a>
        </div>
        <nav className="pm-footer__cols" aria-label="Footer">
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <b>{title}</b>
              {links.map(({ label, href }) => (
                <Link key={label} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <div className="pm-footer__end">
        <span>© PeerMatch</span>
        <span>Publication data from OpenAlex</span>
      </div>
    </footer>
  );
}
