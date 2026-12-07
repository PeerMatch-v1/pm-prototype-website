import type { ErrorCode } from "@/contract/error";
import { ReportProblem } from "@/frontend/contact/report-problem";

/** Why a search for reviewers failed, and what to do about it. */
export function Failure({ code, submissionId }: { code?: ErrorCode; submissionId?: string }) {
  return (
    <p className="pm-note" role="alert">
      {code === "not_signed_in" ? (
        <span>
          You&apos;re no longer signed in.{" "}
          <a href="/sign-in" target="_blank">
            Sign in
          </a>{" "}
          in another tab, then try again here.
        </span>
      ) : code === "daily_submission_limit_reached" ? (
        "You created every submission you can today. Try again tomorrow, after midnight UTC."
      ) : code === "provider_quota_exceeded" ? (
        "PeerMatch reached its usage limit for the AI service, so it can't find reviewers right now. Try again later."
      ) : (
        <span>
          The search for reviewers failed. Try again. If it keeps failing,{" "}
          <ReportProblem submissionId={submissionId} />.
        </span>
      )}
    </p>
  );
}
