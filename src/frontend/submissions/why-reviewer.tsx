import type { ReactNode, Ref } from "react";
import type { Article, SubmissionResponse } from "@/contract/submissions";
import { MatchBadge } from "./match";
import { MatchChart } from "./match-chart";
import { educationName, type RankedReviewer } from "./reviewers";

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
const SUFFIXES: Record<string, string> = { one: "st", two: "nd", few: "rd" };
const ordinal = (place: number) => `${place}${SUFFIXES[ordinals.select(place)] ?? "th"}`;

type Props = {
  ref: Ref<HTMLElement>;
  submission: SubmissionResponse;
  /** The reviewers in the list, which the buttons go through. */
  found: RankedReviewer[];
  reviewer: RankedReviewer;
  onSelect: (id: string) => void;
};

/** The reasons a reviewer was chosen, as data the user can check. */
export function WhyReviewer({ ref, submission, found, reviewer, onSelect }: Props) {
  const article = submission.articles.find(({ id }) => id === reviewer.articleId)!;
  const place = found.indexOf(reviewer);
  const step = (name: string, other?: RankedReviewer) => (
    <button type="button" disabled={!other} onClick={() => onSelect(other!.id)}>
      {name}
    </button>
  );

  return (
    <section ref={ref} className="su-why" aria-labelledby="why">
      <header>
        <MatchBadge match={reviewer.match} />
        <h2 id="why">Why {reviewer.name}?</h2>
        {step("Previous", found[place - 1])}
        {step("Next", found[place + 1])}
      </header>
      <Closeness submission={submission} reviewer={reviewer} article={article} />
      <Texts submission={submission} reviewer={reviewer} article={article} />
      <Authors submission={submission} reviewer={reviewer} article={article} />
      {reviewer.otherArticles.length > 0 && (
        <section>
          <h3>They also wrote</h3>
          <ul className="su-why__others">
            {reviewer.otherArticles.map(({ id, title, publicationYear, match }) => (
              <li key={id}>
                <MatchBadge match={match} />
                {title} ({publicationYear})
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

type Reason = { submission: SubmissionResponse; reviewer: RankedReviewer; article: Article };

function Closeness({ submission: { matchCounts }, reviewer: { match }, article }: Reason) {
  const compared = matchCounts.reduce((sum, count) => sum + count, 0);
  const { place } = article;
  return (
    <section className="su-why__closeness">
      <div>
        <h3>
          {place === null
            ? "Their article was among the closest"
            : `Their article is the ${place === 1 ? "closest" : `${ordinal(place)} closest`} to yours`}
        </h3>
        <p>
          “{article.title}” ({article.publicationYear}) matches {match.percentage}%.
          {compared > 0 &&
            ` We compared the meaning of your title, abstract and keywords with ${compared.toLocaleString("en")} articles.`}
        </p>
      </div>
      {compared > 0 && <MatchChart counts={matchCounts} match={match} />}
    </section>
  );
}

/** The text, with the terms and their plurals highlighted. */
function Marked({ text, terms }: { text: string; terms: string[] }): ReactNode {
  if (terms.length === 0) return text;
  const parts = text.split(new RegExp(`(?<!\\p{L})((?:${terms.join("|")})s?)(?!\\p{L})`, "giu"));
  // The odd parts are the terms.
  return parts.map((part, index) => (index % 2 ? <mark key={index}>{part}</mark> : part));
}

function Texts({ submission, reviewer, article }: Reason) {
  const terms = article.sharedTerms;
  const texts = [
    { owner: "Your submission", ...submission },
    { owner: `${reviewer.name}’s article`, ...article },
  ];
  return (
    <section>
      <h3>{terms.length > 0 ? "What the two texts have in common" : "The two texts share no distinctive terms"}</h3>
      <p>
        {terms.length > 0 && "The highlighted terms are distinctive and appear in both. "}
        The match comes from the meaning of the whole texts, not from single terms.
      </p>
      <div className="su-why__texts">
        {texts.map(({ owner, title, abstract }) => (
          <article key={owner}>
            <small>{owner}</small>
            <h4>
              <Marked text={title} terms={terms} />
            </h4>
            <p>{abstract ? <Marked text={abstract} terms={terms} /> : "No abstract on record."}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Authors({ submission: { reviewers }, reviewer, article }: Reason) {
  function outcomeOf({ id, hasConflict, isOutOfRange }: Article["authors"][number]) {
    const recommended = reviewers.find((other) => other.id === id);
    if (recommended) return recommended.articleId === article.id ? "Recommended" : "Recommended for another article";
    if (hasConflict) return "Left out: wrote your submission, or an article with its authors";
    return isOutOfRange ? "Left out: too far from you, or location unknown" : "";
  }

  return (
    <section>
      <h3>
        Chosen from the article’s {article.authors.length === 1 ? "only author" : `${article.authors.length} authors`}
      </h3>
      <p>
        The author score goes up to 100: 50 for position, 30 for education and 20 for publications. The highest scores are
        recommended first.
      </p>
      <div className="su-why__authors" tabIndex={0} role="region" aria-label="Authors of the article">
        <table>
          <thead>
            <tr>
              <th>Author</th>
              <th>Position</th>
              <th>Education</th>
              <th>Publications</th>
              <th>Author score</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            {article.authors.map((author) => (
              <tr key={author.id} className={author.id === reviewer.id ? "is-chosen" : undefined}>
                <td>{author.name}</td>
                <td>{ordinal(author.place)}</td>
                <td>{educationName(author.education)}</td>
                <td>{author.publicationCount?.toLocaleString("en") ?? "Not recorded"}</td>
                <td>{author.score.toFixed(1)}</td>
                <td>{outcomeOf(author)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
