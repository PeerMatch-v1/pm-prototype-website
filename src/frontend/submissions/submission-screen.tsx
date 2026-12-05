"use client";

import { useParams } from "next/navigation";
import { submissionResponse } from "@/contract/submissions";
import { SignedIn } from "@/frontend/account/signed-in";
import { useApi } from "@/frontend/use-api";
import { LoadFailed } from "@/frontend/articles/load-failed";
import { Shortlist } from "./shortlist";

export function SubmissionScreen() {
  const { id } = useParams<{ id: string }>();
  return (
    <SignedIn why="Sign in to see this submission.">
      <Submission key={id} id={id} />
    </SignedIn>
  );
}

function Submission({ id }: { id: string }) {
  const { result, retry, replace } = useApi(`/api/v1/submissions/${id}`, submissionResponse);

  if (result.status === "loading") {
    return (
      <p className="ar-none" role="status">
        Loading reviewers…
      </p>
    );
  }
  if (result.status === "loaded") return <Shortlist submission={result.body} onRun={replace} />;
  if (result.code === "not_found") return <p className="ar-none">You have no such submission.</p>;
  return <LoadFailed what="The submission" retry={retry} />;
}
