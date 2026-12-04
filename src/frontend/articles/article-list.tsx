import { useState } from "react";
import type { Article } from "@/contract/articles";
import { ORDERS, type Order } from "./explore";
import { FiltersInUse } from "./filter-sections";
import { byline, countArticles, Marked } from "./text";
import type { ExplorerAddress } from "./use-explorer-address";

const ROWS = 40;

type Props = { found: Article[]; open?: Article; address: ExplorerAddress };

export function ArticleList({ found, open, address }: Props) {
  const { filters, order } = address;
  const filtered = Object.values(filters).some(Boolean);
  return (
    <section className="ar-list" aria-label="Articles">
      <header>
        <b role="status">{countArticles(found.length)}</b>
        {filtered && (
          <button type="button" className="ar-link" onClick={address.clear}>
            Clear filters
          </button>
        )}
        <select aria-label="Order" value={order} onChange={(event) => address.sort(event.target.value as Order)}>
          {Object.entries(ORDERS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </header>
      <FiltersInUse address={address} />
      {found.length === 0 && (
        <p className="ar-none">{filtered ? "No articles match these filters." : "There are no articles yet."}</p>
      )}
      {/* The key starts a new list from its first rows. */}
      <Rows key={JSON.stringify([filters, order])} found={found} open={open} address={address} />
    </section>
  );
}

function Rows({ found, open, address }: Props) {
  const [rows, setRows] = useState(ROWS);
  return (
    <>
      <ul>
        {found.slice(0, rows).map((article) => (
          <li key={article.id}>
            <button type="button" aria-pressed={article === open} onClick={() => address.open(article.id)}>
              <b>
                <Marked text={article.title} query={address.filters.query} />
              </b>
              <span>
                <span>
                  {byline(article)}, {article.publicationYear}
                </span>
                <span>Cited by {article.citedByCount.toLocaleString("en")}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {found.length > rows && (
        <button type="button" className="ar-more" onClick={() => setRows(rows + ROWS)}>
          Show more
        </button>
      )}
    </>
  );
}
