import type { ErrorCode } from "@/contract/error";

/** Why a search for reviewers failed, and what to do about it. */
export function Failure({ code }: { code?: ErrorCode }) {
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
      ) : code === "provider_quota_exceeded" ? (
        "PeerMatch reached its usage limit for the AI service, so it can't find reviewers right now. Try again later."
      ) : (
        "The search for reviewers failed. Try again."
      )}
    </p>
  );
}
