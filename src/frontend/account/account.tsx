"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "./auth-client";

/** Who is signed in, with a way to sign out. */
export function Account() {
  const { data: session, isPending } = authClient.useSession();
  const [signOutFailed, setSignOutFailed] = useState(false);
  const router = useRouter();

  // Neon Auth adds this to the address when the user comes back from Google,
  // and its client removes it once the session is loaded.
  const returning = useSearchParams().has("neon_auth_session_verifier");
  const signInFailed = returning && !isPending && !session;

  useEffect(() => {
    if (signInFailed) router.replace("/sign-in?error=no_session");
  }, [signInFailed, router]);

  async function signOut() {
    const { error } = await authClient.signOut().catch((error: unknown) => ({ error }));
    setSignOutFailed(Boolean(error));
  }

  if (isPending || signInFailed) return null;
  if (!session) return <Link className="pm-btn pm-btn--second" href="/sign-in">Sign in</Link>;

  return (
    <>
      <span className="order-last basis-full truncate sm:order-none sm:basis-auto" title={session.user.email}>
        {session.user.email}
      </span>
      <button type="button" className="pm-btn pm-btn--second" onClick={signOut}>
        Sign out
      </button>
      {signOutFailed && <span role="alert">Signing out failed. Try again.</span>}
    </>
  );
}
