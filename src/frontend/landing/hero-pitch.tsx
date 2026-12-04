import { ARTICLES, background, Face } from "./hero-articles";

const REVIEWERS = ARTICLES.slice(0, 3).map((article) => article.reviewer);

function Manuscript() {
  return (
    <svg className="lp-pitch__art lp-pitch__art--page" viewBox="0 0 36 46" aria-hidden="true">
      <rect x="1" y="1" width="34" height="44" rx="3" fill="#fff" stroke="#8FA0BA" strokeWidth="2" />
      <path d="M8 11H28" stroke="#14213A" strokeWidth="4" />
      <path d="M8 20H28M8 27H28M8 34H20" stroke="#B4C0D2" strokeWidth="3" />
    </svg>
  );
}

function Reviewers() {
  return (
    <svg className="lp-pitch__art" viewBox="28 28 336 144" aria-hidden="true">
      <clipPath id="pitch-face">
        <circle cx="100" cy="100" r="66" />
      </clipPath>
      {REVIEWERS.map((reviewer, index) => (
        <g key={reviewer.name} transform={`translate(${index * 96})`}>
          <g clipPath="url(#pitch-face)">
            <rect width="200" height="200" fill={background(reviewer)} />
            <Face {...reviewer} />
          </g>
          <circle cx="100" cy="100" r="66" fill="none" stroke="#fff" strokeWidth="10" />
        </g>
      ))}
    </svg>
  );
}

function Shortlist() {
  return (
    <svg className="lp-pitch__art" viewBox="0 0 48 46" aria-hidden="true">
      {REVIEWERS.map((reviewer, index) => (
        <rect key={reviewer.name} y={4 + index * 14} width={48 - index * 12} height="10" rx="3" fill={reviewer.card} />
      ))}
    </svg>
  );
}

/** The text under the headline. Each picture stays on the same line as the words it shows. */
export function HeroPitch() {
  return (
    <p className="lp-pitch">
      Give us a{" "}
      <b>
        <Manuscript /> manuscript
      </b>
      . We find the{" "}
      <b>
        <Reviewers /> researchers
      </b>{" "}
      who really know the topic, rule out conflicts of interest, and hand you a{" "}
      <b>
        <Shortlist /> ranked shortlist
      </b>
      .
    </p>
  );
}
