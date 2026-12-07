import { useState } from "react";
import type { Article } from "@/contract/articles";
import { Marked } from "./text";
import type { ExplorerAddress } from "./use-explorer-address";

const AUTHORS = 10;
const RELATED = 3;

type Props = { article: Article; articles: Article[]; found: Article[]; address: ExplorerAddress };

/** An article set like a printed paper. Its authors, institutions and topic lead to more articles. */
export function OpenArticle({ article, articles, found, address }: Props) {
  const place = found.indexOf(article);
  const lessCited = articles.filter(({ citedByCount }) => citedByCount < article.citedByCount).length;
  const lessCitedPercent = Math.floor((lessCited / articles.length) * 100);
  const related = articles
    .filter((other) => other !== article && other.topic !== null && other.topic === article.topic)
    .slice(0, RELATED);

  return (
    <article className="ar-article">
      <nav aria-label="Open article">
        <button type="button" className="ar-article__back" onClick={address.close}>
          Back to the list
        </button>
        <span>{place >= 0 && `${place + 1} of ${found.length.toLocaleString("en")}`}</span>
        <button type="button" disabled={place <= 0} onClick={() => address.open(found[place - 1].id)}>
          Previous
        </button>
        <button
          type="button"
          disabled={place < 0 || place === found.length - 1}
          onClick={() => address.open(found[place + 1].id)}
        >
          Next
        </button>
      </nav>
      <h2>
        <Marked text={article.title} query={address.filters.query} />
      </h2>
      <Authors article={article} address={address} />
      <dl>
        <div>
          <dt>Published</dt>
          <dd>{article.publicationYear}</dd>
        </div>
        <div>
          <dt>Cited by</dt>
          <dd>{article.citedByCount.toLocaleString("en")}</dd>
        </div>
        {lessCitedPercent >= 50 && (
          <div>
            <dt>More cited than</dt>
            <dd>{lessCitedPercent}% of all articles here</dd>
          </div>
        )}
      </dl>
      {article.abstract && (
        <>
          <h3>Abstract</h3>
          <p className="ar-article__abstract">{article.abstract}</p>
        </>
      )}
      {article.doi?.startsWith("https://doi.org/") && (
        <a className="pm-btn" href={article.doi} target="_blank" rel="noreferrer">
          Read the original
        </a>
      )}
      {article.topic && (
        <footer data-kind="topic">
          <h3>
            {related.length > 0 ? "More on " : "Topic: "}
            <button type="button" className="ar-link" onClick={() => address.filter({ topic: article.topic ?? "" })}>
              {article.topic}
            </button>
          </h3>
          <ul>
            {related.map(({ id, title }) => (
              <li key={id}>
                <button type="button" onClick={() => address.open(id)}>
                  {title}
                </button>
              </li>
            ))}
          </ul>
        </footer>
      )}
    </article>
  );
}

/** The authors, with numbers that point to their institutions below. */
function Authors({ article, address }: Pick<Props, "article" | "address">) {
  const [all, setAll] = useState(false);
  const authors = all ? article.authors : article.authors.slice(0, AUTHORS);
  const institutions = [...new Set(authors.flatMap((author) => author.institutions))];
  const hidden = article.authors.length - authors.length;

  return (
    <>
      <p className="ar-article__authors" data-kind="author">
        {authors.map((author, index) => (
          <span key={author.id}>
            <button type="button" className="ar-link" onClick={() => address.filter({ author: author.name })}>
              {author.name}
            </button>
            <sup data-kind="institution">
              {author.institutions.map((institution) => institutions.indexOf(institution) + 1).join(",")}
            </sup>
            {index < authors.length - 1 && ","}
          </span>
        ))}
        {hidden > 0 && (
          <button type="button" className="ar-link" onClick={() => setAll(true)}>
            and {hidden} more
          </button>
        )}
      </p>
      {institutions.length > 0 && (
        <ol data-kind="institution">
          {institutions.map((institution) => (
            <li key={institution}>
              <button type="button" onClick={() => address.filter({ institution })}>
                {institution}
              </button>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
