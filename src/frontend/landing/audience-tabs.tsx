"use client";

import { useRef, useState } from "react";

const AUDIENCES = [
  {
    tab: "Journals",
    title: "For journal editors",
    text: "Find reviewers for every submission in minutes, keep a fair load across your reviewer pool, and document why each person was invited.",
    link: "See the journal workflow →",
    points: ["One shortlist per manuscript", "Reviewer history across issues", "Invitations from the journal's address"],
  },
  {
    tab: "Conferences",
    title: "For conference chairs",
    text: "Assign hundreds of submissions to program committee members without manual bidding spreadsheets.",
    link: "See the conference workflow →",
    points: ["Batch matching", "Committee capacity limits", "Conflict checks across the whole committee"],
  },
  {
    tab: "Funding agencies",
    title: "For funding agencies",
    text: "Build review panels for grant calls with experts who have no ties to the applicants.",
    link: "See the panel workflow →",
    points: ["Panel-level diversity", "Applicant conflict checks", "Exportable audit trail"],
  },
  {
    tab: "Thesis committees",
    title: "For thesis committees",
    text: "Suggest external examiners who know the field and have no connection to the candidate or supervisor.",
    link: "See the examiner workflow →",
    points: ["Supervisor conflict checks", "Examiners outside the institution", "Short, explained shortlists"],
  },
];

export function AudienceTabs() {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: React.KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (current + step + AUDIENCES.length) % AUDIENCES.length;
    setCurrent(next);
    tabs.current[next]?.focus();
  }

  return (
    <>
      <div className="lp-tabs" role="tablist" aria-label="Who it's for" onKeyDown={onKeyDown}>
        {AUDIENCES.map(({ tab }, i) => (
          <button
            key={tab}
            ref={(element) => {
              tabs.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`audience-tab-${i}`}
            aria-controls={`audience-${i}`}
            aria-selected={i === current}
            tabIndex={i === current ? 0 : -1}
            className={i === current ? "is-current" : undefined}
            onClick={() => setCurrent(i)}
          >
            {tab}
          </button>
        ))}
      </div>
      {AUDIENCES.map(({ tab, title, text, link, points }, i) => (
        <div
          key={tab}
          role="tabpanel"
          id={`audience-${i}`}
          aria-labelledby={`audience-tab-${i}`}
          className={i === current ? "lp-panel is-current" : "lp-panel"}
        >
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
            <a className="lp-link">{link}</a>
          </div>
          <ul className="lp-ticks">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
