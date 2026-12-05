import { useEffect, useRef, type ReactNode } from "react";
import { MatchBadge } from "./match";
import { placeOf, type RankedReviewer } from "./reviewers";

type Props = {
  reviewers: RankedReviewer[];
  selected: string;
  onSelect: (id: string) => void;
  /** Shows everyone again. Missing when the list isn't filtered. */
  onClearFilter?: () => void;
  /** What to say above the reviewers. */
  children: ReactNode;
};

export function ReviewerList({ reviewers, selected, onSelect, onClearFilter, children }: Props) {
  const list = useRef<HTMLElement>(null);

  // Brings a reviewer picked on the map into view, without moving the page.
  useEffect(() => {
    const row = list.current!.querySelector('[aria-pressed="true"]')!.getBoundingClientRect();
    const header = list.current!.querySelector("header")!.getBoundingClientRect();
    const { bottom } = list.current!.getBoundingClientRect();
    if (row.top < header.bottom) list.current!.scrollTop -= header.bottom - row.top;
    else if (row.bottom > bottom) list.current!.scrollTop += row.bottom - bottom;
  }, [selected]);

  return (
    <section ref={list} className="ar-list su-list" aria-label="Reviewers">
      <header>
        <b role="status">
          {reviewers.length} {reviewers.length === 1 ? "reviewer" : "reviewers"}
        </b>
        {onClearFilter && (
          <button type="button" className="ar-link" onClick={onClearFilter}>
            Clear filter
          </button>
        )}
      </header>
      {children}
      <ul>
        {reviewers.map((reviewer) => (
          <li key={reviewer.id}>
            <button type="button" aria-pressed={reviewer.id === selected} onClick={() => onSelect(reviewer.id)}>
              <MatchBadge match={reviewer.match} />
              <span className="su-list__person">
                <b>
                  {reviewer.rank}. {reviewer.name}
                </b>
                {placeOf(reviewer)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
