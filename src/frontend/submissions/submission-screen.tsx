"use client";

import { useParams } from "next/navigation";
import { submissionResponse, type SubmissionResponse } from "@/contract/submissions";
import { SignedIn } from "@/frontend/account/signed-in";
import { useApi } from "@/frontend/use-api";
import { LoadFailed } from "@/frontend/articles/load-failed";
import { MatchBadge, PoorMatches } from "./match";
import { placeOf } from "./reviewers";

export function SubmissionScreen() {
  const { id } = useParams<{ id: string }>();
  return (
    <SignedIn why="Sign in to see this submission.">
      <Submission key={id} id={id} />
    </SignedIn>
  );
}

function Submission({ id }: { id: string }) {
  const { result, retry } = useApi(`/api/v1/submissions/${id}`, submissionResponse);

  if (result.status === "loading") {
    return (
      <p className="ar-none" role="status">
        Loading reviewers…
      </p>
    );
  }
  if (result.status === "loaded") return <Shortlist submission={result.body} />;
  if (result.code === "not_found") return <p className="ar-none">You have no such submission.</p>;
  return <LoadFailed what="The submission" retry={retry} />;
}

function Shortlist({ submission: { title, reviewers } }: { submission: SubmissionResponse }) {
  return (
    <section className="ar-list su-reviewers">
      <h1 className="pm-h3">{title}</h1>
      {reviewers.length === 0 ? (
        <p className="ar-none">Nobody could be shortlisted for this submission.</p>
      ) : (
        <>
          <PoorMatches reviewers={reviewers} />
          <ol>
            {reviewers.map((reviewer) => (
              <li key={reviewer.id}>
                <MatchBadge match={reviewer.match} />
                <span>
                  <b>{reviewer.name}</b>
                  {placeOf(reviewer)}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
