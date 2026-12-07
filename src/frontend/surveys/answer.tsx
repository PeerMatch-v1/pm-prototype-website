import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { CitedArticle } from "@/contract/surveys";
import { MatchBadge } from "@/frontend/submissions/match";
import { splitEmphasis } from "./emphasis";

/** The answer's text, with its **bold** and *italic*, and each citation, such as [W1] or [W1, W2], as the numbers of its cards. */
export function AnswerText({ content, citations }: { content: string; citations: CitedArticle[] }) {
  return (
    <p className="sv-answer__text">
      {splitEmphasis(content).map((span, index) => {
        let node: ReactNode = <Cited text={span.text} citations={citations} />;
        if (span.em) node = <em>{node}</em>;
        if (span.strong) node = <strong>{node}</strong>;
        return <Fragment key={index}>{node}</Fragment>;
      })}
    </p>
  );
}

function Cited({ text, citations }: { text: string; citations: CitedArticle[] }) {
  return text.split(/(\[[^\][]+\])/g).map((part, index) => {
    const keys = part.startsWith("[") ? part.slice(1, -1).split(/[\s,;]+/).filter(Boolean) : [];
    const cited = keys.flatMap((key) => citations.find((article) => article.key === key) ?? []);
    // Brackets that cite nothing the search found stay as they are.
    if (cited.length === 0) return <Fragment key={index}>{part}</Fragment>;
    return (
      <Fragment key={index}>
        {cited.map((article) => (
          <a key={article.key} className="sv-cite" href={`#${anchorOf(article)}`} title={article.title}>
            {citations.indexOf(article) + 1}
          </a>
        ))}
      </Fragment>
    );
  });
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
