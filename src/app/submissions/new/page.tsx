import type { Metadata } from "next";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import "@/frontend/submissions/submissions.css";
import { AppNav } from "@/frontend/app-nav";
import { NewSubmissionScreen } from "@/frontend/submissions/new-submission-screen";

export const metadata: Metadata = { title: "New submission" };

export default function NewSubmissionPage() {
  return (
    <div className="pm ar-page su-page">
      <AppNav current="/submissions/new" />
      <main>
        <Suspense>
          <NewSubmissionScreen />
        </Suspense>
      </main>
    </div>
  );
}
