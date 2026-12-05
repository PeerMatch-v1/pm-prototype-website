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

const day = new Intl.DateTimeFormat("en", { dateStyle: "long" });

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
  return (
    <section className="su-submissions">
      <header>
        <h1 className="pm-h2">Submissions</h1>
        <Link className="pm-btn" href="/submissions/new">
          New submission
        </Link>
      </header>
      {submissions.length === 0 ? (
        <p>You have no submissions yet.</p>
      ) : (
        <ul>
          {submissions.map(({ id, title, createdAt }) => (
            <li key={id}>
              <Link href={`/submissions/${id}`}>{title}</Link>
              <time dateTime={createdAt}>{day.format(new Date(createdAt))}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
