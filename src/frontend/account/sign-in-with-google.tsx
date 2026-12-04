"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "./auth-client";

export function SignInWithGoogle() {
  // Neon Auth sends the user back here with an error when Google sign-in fails.
  const returnedWithError = useSearchParams().has("error");
  const [attemptFailed, setAttemptFailed] = useState<boolean>();
  const failed = attemptFailed ?? returnedWithError;

  async function signIn() {
    setAttemptFailed(false);
    const { error } = await authClient.signIn
      .social({ provider: "google", callbackURL: "/articles", errorCallbackURL: "/sign-in" })
      .catch((error: unknown) => ({ error }));
    setAttemptFailed(Boolean(error));
  }

  return (
    <>
      {failed && (
        <p className="pm-note pm-note--warn" role="alert">
          You weren&apos;t signed in. Try again.
        </p>
      )}
      <button type="button" className="pm-btn" onClick={signIn}>
        Continue with Google
      </button>
    </>
  );
}
