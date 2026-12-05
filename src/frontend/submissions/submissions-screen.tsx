"use client";

import Link from "next/link";
import { submissionsResponse } from "@/contract/submissions";
import { SignedIn } from "@/frontend/account/signed-in";
import { LoadFailed } from "@/frontend/articles/load-failed";
import { useApi } from "@/frontend/use-api";

export function SubmissionsScreen() {
  return (
    <SignedIn why="Sign in to see your submissions.">
      <Submissions />
    </SignedIn>
  );
}

const day = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const DAY = 86_400_000;

/** "yesterday", "3 weeks ago", "2 months ago". */
function since(iso: string) {
  const days = Math.round((new Date(iso).getTime() - Date.now()) / DAY);
  if (days > -7) return relative.format(days, "day");
  if (days > -60) return relative.format(Math.round(days / 7), "week");
  return relative.format(Math.round(days / 30), "month");
}

function Submissions() {
  const { result, retry } = useApi("/api/v1/submissions", submissionsResponse);

  if (result.status === "loading") {
    return (
      <p className="ar-none" role="status">
        Loading submissions…
      </p>
    );
  }
  if (result.status === "failed") return <LoadFailed what="Your submissions" retry={retry} />;

  const { submissions } = result.body;
  const [latest] = submissions;
  return (
    <section className="su-desk">
      <header className="su-desk__band pm-on-ink">
        <div>
          <h1>Submissions</h1>
          <p>
            {submissions.length} {submissions.length === 1 ? "manuscript" : "manuscripts"}
            {latest && ` · the last one ${since(latest.createdAt)}`}
          </p>
        </div>
        <Link className="pm-btn pm-btn--hard pm-btn--yellow" href="/submissions/new">
          New submission
        </Link>
      </header>
      <ul className="su-desk__grid">
        <li>
          <Link className="su-desk__new" href="/submissions/new">
            <span aria-hidden="true">＋</span>
            <b>Start a new search</b>
            <small>Title, abstract and keywords are enough.</small>
          </Link>
        </li>
        {submissions.map(({ id, title, createdAt }, index) => (
          <li key={id}>
            <Link className="su-desk__paper" href={`/submissions/${id}`}>
              <small>
                Nº {String(submissions.length - index).padStart(2, "0")} ·{" "}
                <time dateTime={createdAt}>{day.format(new Date(createdAt))}</time>
              </small>
              <b>{title}</b>
              <span>See reviewers →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
