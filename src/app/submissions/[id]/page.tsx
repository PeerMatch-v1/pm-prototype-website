import type { Metadata } from "next";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import "@/frontend/submissions/submissions.css";
import { AppNav } from "@/frontend/app-nav";
import { SubmissionScreen } from "@/frontend/submissions/submission-screen";

export const metadata: Metadata = { title: "Reviewers" };

export default function SubmissionPage() {
  return (
    <div className="pm ar-page su-page">
      <AppNav current="/submissions" />
      <main>
        <Suspense>
          <SubmissionScreen />
        </Suspense>
      </main>
    </div>
  );
}
