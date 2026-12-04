import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInWithGoogle } from "@/frontend/account/sign-in-with-google";
import { AppHeader } from "@/frontend/app-header";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="pm min-h-screen">
      <AppHeader />
      <main className="mx-auto grid max-w-[420px] gap-6 px-6 py-20">
        <h1 className="pm-h1">Sign in</h1>
        <Suspense>
          <SignInWithGoogle />
        </Suspense>
      </main>
    </div>
  );
}
