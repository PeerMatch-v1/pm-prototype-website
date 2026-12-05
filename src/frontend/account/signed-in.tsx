"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { authClient } from "./auth-client";

/** Shows its content to signed-in users, and asks everyone else to sign in. */
export function SignedIn({ why, children }: { why: string; children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const [wasSignedIn, setWasSignedIn] = useState(false);
  if (session && !wasSignedIn) setWasSignedIn(true);

  if (session) return children;
  if (isPending) {
    return (
      <p className="ar-none" role="status">
        Loading…
      </p>
    );
  }
  return (
    <div className="ar-none">
      <p className="pm-strong">{why}</p>
      {/* When the session ends, another tab keeps what the user was doing here. */}
      <Link className="pm-btn" href="/sign-in" target={wasSignedIn ? "_blank" : undefined}>
        Sign in
      </Link>
    </div>
  );
}
