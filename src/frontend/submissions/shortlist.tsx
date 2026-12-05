import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import type { SubmissionResponse } from "@/contract/submissions";
import { MATCHES, PoorMatches } from "./match";
import { ReviewerFilters } from "./reviewer-filters";
import { ReviewerList } from "./reviewer-list";
import { FILTERS, placeOf, type Filter } from "./reviewers";
import { RunAgain } from "./run-again";
import { WhyReviewer } from "./why-reviewer";

// Leaflet only works in the browser.
const ReviewerMap = dynamic(() => import("./reviewer-map"), { ssr: false });

type Props = { submission: SubmissionResponse; onRun: (submission: SubmissionResponse) => void };

/** The options and filters, the list and the map, side by side when there is room. The reasons come below. */
export function Shortlist({ submission, onRun }: Props) {
  const { title, reviewers } = submission;
  const [filter, setFilter] = useState<Filter>();
  const [selected, setSelected] = useState<string>();

  const why = useRef<HTMLElement>(null);

  const found = useMemo(() => {
    const ranked = reviewers.map((reviewer, index) => ({ ...reviewer, rank: index + 1 }));
    return filter ? ranked.filter((reviewer) => FILTERS[filter.by](reviewer) === filter.value) : ranked;
  }, [reviewers, filter]);
  const open = found.find(({ id }) => id === selected) ?? found[0];

  function show(next: SubmissionResponse) {
    setFilter(undefined);
    setSelected(undefined);
    onRun(next);
  }

  return (
    <>
      <div className="su-explorer">
        <aside className="ar-filters is-shown" aria-label="Options and filters">
          <details className="ar-section" open>
            <summary>Your submission</summary>
            <div>
              <h1>{title}</h1>
              <RunAgain submission={submission} onRun={show} />
            </div>
          </details>
          {open && <ReviewerFilters reviewers={reviewers} filter={filter} onFilter={setFilter} />}
        </aside>
        {open ? (
          <>
            <ReviewerList
              reviewers={found}
              selected={open.id}
              onSelect={setSelected}
              onClearFilter={filter && (() => setFilter(undefined))}
            >
              <PoorMatches best={reviewers[0].match} />
            </ReviewerList>
            <section className="su-map" aria-label="Map">
              <ReviewerMap reviewers={found} selected={open.id} onSelect={setSelected} />
              <ul className="su-legend" aria-label="Match colors">
                {MATCHES.map(({ name, range, color, text }) => (
                  <li key={name} style={{ background: color, color: text }}>
                    {name} <small>{range}</small>
                  </li>
                ))}
              </ul>
              <div className="su-selected">
                <span>
                  <b>{open.name}</b>
                  {placeOf(open)}
                </span>
                <button type="button" className="pm-btn pm-btn--small" onClick={() => why.current!.scrollIntoView()}>
                  See why
                </button>
              </div>
            </section>
          </>
        ) : (
          <p className="ar-none su-nobody">
            {submission.options.range
              ? "Nobody could be shortlisted this close to you. Choose a longer distance and run it again."
              : "Nobody could be shortlisted for this submission. Use more articles and run it again."}
          </p>
        )}
      </div>
      {open && <WhyReviewer ref={why} submission={submission} found={found} reviewer={open} onSelect={setSelected} />}
    </>
  );
}
