"use client";

import Link from "next/link";
import { Suspense } from "react";
import { authClient } from "@/frontend/account/auth-client";
import { SignInWithGoogle } from "@/frontend/account/sign-in-with-google";

/** The button in the menu. It drops a conference badge, still without a name, to sign in with. */
export function SignInBadge({ onClick }: { onClick: () => void }) {
  const { data: session } = authClient.useSession();

  if (session) {
    return (
      <Link className="lp-signin" href="/articles">
        Go to articles
      </Link>
    );
  }

  return (
    <>
      <button className="lp-signin" type="button" popoverTarget="sign-in-badge" onClick={onClick}>
        Sign in
      </button>
      <div className="lp-badge" id="sign-in-badge" popover="auto" role="dialog" aria-labelledby="sign-in-title">
        <div className="lp-badge__swing">
          <div className="lp-badge__card">
            <svg className="lp-badge__photo" viewBox="0 0 264 132" aria-hidden="true">
              <g fill="#A9C6F5" stroke="#fff" strokeWidth="2.5" strokeDasharray="7 6">
                <path d="M72 140C72 106 98 94 132 94S192 106 192 140" />
                <circle cx="132" cy="62" r="27" />
              </g>
            </svg>
            <div className="lp-badge__text">
              <h2 id="sign-in-title">Sign in to PeerMatch</h2>
              <p>New here? This creates your account too.</p>
              <Suspense>
                <SignInWithGoogle />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
