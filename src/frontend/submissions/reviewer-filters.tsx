import type { Reviewer } from "@/contract/submissions";
import { countValues, FILTERS, type Filter } from "./reviewers";

type Props = { reviewers: Reviewer[]; filter?: Filter; onFilter: (filter?: Filter) => void };

/** Statistics about the reviewers, which also filter them. */
export function ReviewerFilters({ reviewers, filter, onFilter }: Props) {
  return (Object.keys(FILTERS) as Filter["by"][]).map((by) => (
    <details key={by} className="ar-section" open>
      <summary>{by}</summary>
      <div className="ar-bars">
        <ul>
          {countValues(reviewers, by).map(({ value, count }) => {
            const chosen = filter?.by === by && filter.value === value;
            return (
              <li key={value}>
                <button type="button" aria-pressed={chosen} onClick={() => onFilter(chosen ? undefined : { by, value })}>
                  <span>{value}</span>
                  <span>{count}</span>
                  <i style={{ width: `${(count / reviewers.length) * 100}%` }} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  ));
}
