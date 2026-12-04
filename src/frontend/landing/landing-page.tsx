import Link from "next/link";
import { AudienceTabs } from "./audience-tabs";
import { Demo } from "./demo";
import { HeroArticles } from "./hero-articles";
import { HeroHeadline } from "./hero-headline";
import { HeroPitch } from "./hero-pitch";
import "./landing.css";
import { Brand, Nav } from "./nav";
import { Reveal } from "./reveal";

function Features() {
  return (
    <>
      <section className="lp-head lp-intro" id="product">
        <Reveal>
          <h2>
            Everything between <mark>submitted</mark> and <mark>under review</mark>
          </h2>
          <p className="lp-lede">The slow parts of finding reviewers, done before you open your inbox.</p>
        </Reveal>
      </section>

      <section className="lp-feature" id="expertise-matching">
        <Reveal className="lp-feature__text">
          <span className="lp-feature__number">01</span>
          <h3>Expertise matching</h3>
          <p>
            We compare your manuscript with what researchers actually published, not the keywords they once selected in
            a profile.
          </p>
          <ul className="lp-ticks">
            <li>Matches on titles, abstracts and references</li>
            <li>Recent work counts more than old work</li>
            <li>Every score comes with its reasons</li>
          </ul>
        </Reveal>
        <Reveal className="lp-feature__art">
          <article className="lp-card lp-explain">
            <header>
              <span className="lp-av lp-av--1">AO</span>
              <div>
                <b>Dr. Amara Okafor</b>
                <small>Northfield University · Toronto</small>
              </div>
              <em>94%</em>
            </header>
            <p className="lp-label">Why this match</p>
            <ul>
              <li>
                <span className="lp-ic lp-ic--1">≈</span>
                <div>
                  <b>12 closely related papers</b>
                  <small>since 2021, incl. graph models for docking</small>
                </div>
              </li>
              <li>
                <span className="lp-ic lp-ic--3">#</span>
                <div>
                  <b>Shared topics</b>
                  <small>
                    <i>GNNs</i>
                    <i>binding affinity</i>
                    <i>self-supervision</i>
                  </small>
                </div>
              </li>
              <li>
                <span className="lp-ic lp-ic--2">↻</span>
                <div>
                  <b>Cited by the manuscript</b>
                  <small>2 of the authors&apos; references</small>
                </div>
              </li>
            </ul>
          </article>
        </Reveal>
      </section>

      <section className="lp-feature lp-feature--rev" id="conflict-checks">
        <Reveal className="lp-feature__text">
          <span className="lp-feature__number">02</span>
          <h3>
            <span>Conflict-of-interest</span> checks
          </h3>
          <p>
            Before anyone gets an invitation, we look for relationships that could bias a review, and show you exactly
            what we found.
          </p>
          <ul className="lp-ticks">
            <li>Co-authorships in the last five years</li>
            <li>Shared current or recent affiliations</li>
            <li>Advisor and student relationships</li>
          </ul>
        </Reveal>
        <Reveal className="lp-feature__art">
          <ConflictCheck />
        </Reveal>
      </section>

      <section className="lp-feature" id="workload">
        <Reveal className="lp-feature__text">
          <span className="lp-feature__number">03</span>
          <h3>Workload and geographic balance</h3>
          <p>
            We favor reviewers who have room, and spread invitations across regions so the same few people aren&apos;t
            asked every week.
          </p>
          <ul className="lp-ticks">
            <li>Open reviews tracked across your workspace</li>
            <li>Limits you set per reviewer</li>
            <li>A shortlist that isn&apos;t all from one country</li>
          </ul>
        </Reveal>
        <Reveal className="lp-feature__art">
          <article className="lp-card lp-load">
            <p className="lp-label">Open reviews</p>
            <OpenReviews name="Okafor" open={1} limit={4} />
            <OpenReviews name="Reyes" open={0} limit={3} />
            <OpenReviews name="Raman" open={2} limit={4} />
            <OpenReviews name="Lindqvist" open={4} limit={4} />
            <p className="lp-label">Regions on the shortlist</p>
            <div className="lp-load__regions">
              <span>Americas · 2</span>
              <span>Europe · 2</span>
              <span>Asia · 2</span>
            </div>
          </article>
        </Reveal>
      </section>
    </>
  );
}

const CHECKED = [
  { name: "Prof. Tomás Reyes", initials: "TR", result: "No links to the authors" },
  { name: "Dr. Mei Lin Zhou", initials: "MZ", result: "Wrote a paper with L. Novak in 2023", conflict: true },
  { name: "Dr. Priya Raman", initials: "PR", result: "No links to the authors" },
];

/** Reviewers checked one at a time against the authors. */
function ConflictCheck() {
  return (
    <article className="lp-card lp-coi">
      <p className="lp-label">Manuscript authors</p>
      <div className="lp-coi__authors">
        <span className="lp-chip">R. Alvarez</span>
        <span className="lp-chip">K. Mensah</span>
        <span className="lp-chip is-linked">L. Novak</span>
      </div>
      <p className="lp-label">Reviewers to check</p>
      <ul>
        {CHECKED.map(({ name, initials, result, conflict }, index) => (
          <li
            key={name}
            className={conflict ? "is-conflict" : undefined}
            style={{ "--turn": index } as React.CSSProperties}
          >
            <span className={`lp-av lp-av--${index + 1}`}>{initials}</span>
            <div>
              <b>{name}</b>
              <small>{result}</small>
            </div>
            <span className="lp-coi__verdict">
              <i aria-hidden="true">Checking…</i>
              <em>{conflict ? "✕ Excluded" : "✓ Clear"}</em>
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}

function OpenReviews({ name, open, limit }: { name: string; open: number; limit: number }) {
  const share = { "--w": `${(open / limit) * 100}%` } as React.CSSProperties;
  return (
    <div className={open === limit ? "lp-load__row is-full" : "lp-load__row"}>
      <span>{name}</span>
      <i style={share} />
      <b>
        {open} / {limit}
      </b>
    </div>
  );
}

function HowItWorks() {
  return (
    <section className="lp-how" id="how-it-works">
      <div className="lp-head">
        <h2>From manuscript to invitation in three steps</h2>
      </div>
      <ol>
        <li>
          <span className="lp-how__ic">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 3H6a1 1 0 00-1 1v16a1 1 0 001 1h12a1 1 0 001-1V8z" />
              <path d="M14 3v5h5M9 13h6M9 17h4" />
            </svg>
          </span>
          <b>Submit</b>
          <p>Type or paste the title, abstract and keywords, or upload a PDF.</p>
        </li>
        <li>
          <span className="lp-how__ic">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
          </span>
          <b>Review the shortlist</b>
          <p>Ranked reviewers on a map, each with the reasons behind the match.</p>
        </li>
        <li>
          <span className="lp-how__ic">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16v12H4z" />
              <path d="M4 7l8 6 8-6" />
            </svg>
          </span>
          <b>Invite</b>
          <p>Invitations go out from your own editorial address.</p>
        </li>
      </ol>
    </section>
  );
}

function Questions() {
  return (
    <section className="lp-faq" id="faq">
      <div className="lp-head">
        <h2>Frequently asked questions</h2>
      </div>
      <div className="lp-faq__grid">
        <details open>
          <summary>Where do reviewer profiles come from?</summary>
          <p>[draft] Public publication records and researcher profiles. Reviewers can claim and edit theirs.</p>
        </details>
        <details>
          <summary>Do you store my manuscripts?</summary>
          <p>[draft] Only while matching, unless you choose to keep a history.</p>
        </details>
        <details>
          <summary>How is the match score calculated?</summary>
          <p>
            From topical similarity between your manuscript and each researcher&apos;s recent work, adjusted for
            workload.
          </p>
        </details>
        <details>
          <summary>Does it work with my submission system?</summary>
          <p>Copy and paste works everywhere; integrations are on the roadmap.</p>
        </details>
        <details>
          <summary>Can I exclude specific reviewers?</summary>
          <p>Yes, per manuscript or across your workspace.</p>
        </details>
        <details>
          <summary>Is there a free plan?</summary>
          <p>Your first 50 submissions are free.</p>
        </details>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-footer__in lp-footer__main">
        <div>
          <h2>Your next reviewer is one manuscript away.</h2>
          <p>Free for your first 50 submissions. No credit card.</p>
          <div className="lp-footer__actions">
            <Link href="/articles" className="lp-btn lp-btn--big lp-btn--white">
              Browse articles
            </Link>
          </div>
        </div>
        <nav className="lp-footer__cols" aria-label="Footer">
          <div>
            <b>Product</b>
            <a href="#expertise-matching">Expertise matching</a>
            <a href="#conflict-checks">Conflict checks</a>
            <a href="#workload">Workload</a>
            <a>Pricing</a>
          </div>
          <div>
            <b>Solutions</b>
            <a href="#solutions">Journals</a>
            <a href="#solutions">Conferences</a>
            <a href="#solutions">Funding agencies</a>
            <a href="#solutions">Thesis committees</a>
          </div>
          <div>
            <b>Company</b>
            <a>About</a>
            <a>Contact</a>
            <a>Privacy</a>
            <a>Terms</a>
          </div>
        </nav>
      </div>
      <div className="lp-footer__in lp-footer__end">
        <Brand />
        <span>© PeerMatch</span>
      </div>
    </footer>
  );
}

export function LandingPage() {
  return (
    <div className="landing">
      <Nav />
      <main>
        <div className="lp-hero">
          <HeroArticles />
          <section className="lp-hero__text">
            <HeroHeadline />
            <HeroPitch />
            <div className="lp-hero__actions">
              <Link href="/articles" className="lp-btn lp-btn--accent lp-btn--big">
                Browse articles
              </Link>
            </div>
          </section>
        </div>
        <Demo />
        <Features />
        <HowItWorks />
        <section className="lp-audience" id="solutions">
          <div className="lp-head">
            <h2>Built for anyone who needs reviewers</h2>
          </div>
          <AudienceTabs />
        </section>
        <Questions />
      </main>
      <Footer />
    </div>
  );
}
