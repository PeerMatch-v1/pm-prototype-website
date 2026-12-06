import Link from "next/link";
import { Fragment } from "react";
import type { CitedArticle } from "@/contract/surveys";
import { MatchBadge } from "@/frontend/submissions/match";

/** The answer's text, with each citation as the number of its card. */
export function AnswerText({ content, citations }: { content: string; citations: CitedArticle[] }) {
  const parts = content.split(/(\[[^\][\s]+\])/g);
  return (
    <p className="sv-answer__text">
      {parts.map((part, index) => {
        const place = citations.findIndex(({ key }) => `[${key}]` === part);
        if (place < 0) return <Fragment key={index}>{part}</Fragment>;
        return (
          <a key={index} className="sv-cite" href={`#${anchorOf(citations[place])}`} title={citations[place].title}>
            {place + 1}
          </a>
        );
      })}
    </p>
  );
}

const anchorOf = ({ key }: CitedArticle) => `cited-${key}`;

/** The cited articles, numbered as the text cites them. Each opens in the article explorer. */
export function CitedArticles({ articles }: { articles: CitedArticle[] }) {
  if (articles.length === 0) return null;
  return (
    <ol className="sv-cards" aria-label="Cited articles">
      {articles.map((article, index) => (
        <li key={article.id} id={anchorOf(article)}>
          <Link className="sv-card" href={`/articles?article=${encodeURIComponent(article.id)}`}>
            <span className="sv-card__place">{index + 1}</span>
            <b>{article.title}</b>
            <small>
              {article.publicationYear} · {authorsOf(article.authors)}
            </small>
            <span className="sv-card__facts">
              {article.field && <span className="pm-tag pm-tag--blue">{article.field}</span>}
              <span className="pm-tag">Cited by {article.citedByCount.toLocaleString("en")}</span>
              <MatchBadge match={article.match} />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function authorsOf(authors: string[]) {
  if (authors.length === 0) return "Authors unknown";
  if (authors.length <= 3) return authors.join(", ");
  return `${authors.slice(0, 2).join(", ")} and ${authors.length - 2} more`;
}
