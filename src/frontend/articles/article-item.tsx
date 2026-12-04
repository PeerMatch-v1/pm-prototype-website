import type { Article } from "@/contract/articles";

export function ArticleItem({ article }: { article: Article }) {
  return (
    <li className="grid gap-2 px-6 py-5">
      <h2 className="pm-strong text-[18px] leading-snug">{article.title}</h2>
      <div className="pm-small flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>{article.publicationYear}</span>
        {article.topic && <span className="pm-tag pm-tag--blue whitespace-normal!">{article.topic}</span>}
        <span>Cited by {article.citedByCount.toLocaleString("en")}</span>
      </div>
      <ul className="flex list-none flex-wrap gap-x-4 gap-y-1 p-0" aria-label="Authors">
        {article.authors.map(({ id, name, institutions }) => (
          <li key={id}>
            {name}
            {institutions.length > 0 && <span className="pm-small"> · {institutions.join(", ")}</span>}
          </li>
        ))}
      </ul>
      {article.abstract && (
        <details>
          <summary className="w-fit cursor-pointer font-semibold">Abstract</summary>
          <p className="max-w-[75ch] pt-2">{article.abstract}</p>
        </details>
      )}
      {article.doi && (
        <a className="w-fit" href={article.doi} target="_blank" rel="noreferrer" aria-label={`Read the original of ${article.title}`}>
          Read the original
        </a>
      )}
    </li>
  );
}
