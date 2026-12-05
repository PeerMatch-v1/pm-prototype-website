import type { ErrorCode } from "@/contract/error";

/** Why a search for reviewers failed, and what to do about it. */
export function Failure({ code }: { code?: ErrorCode }) {
  return (
    <p className="pm-note pm-note--warn" role="alert">
      {code === "not_signed_in" ? (
        <span>
          You&apos;re no longer signed in.{" "}
          <a href="/sign-in" target="_blank">
            Sign in
          </a>{" "}
          in another tab, then try again here.
        </span>
      ) : (
        "The search for reviewers failed. Try again."
      )}
    </p>
  );
}
