import type { Metadata } from "next";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import "@/frontend/submissions/submissions.css";
import { AppNav } from "@/frontend/app-nav";
import { SubmissionsScreen } from "@/frontend/submissions/submissions-screen";

export const metadata: Metadata = { title: "Submissions" };

export default function SubmissionsPage() {
  return (
    <div className="pm ar-page su-page">
      <AppNav current="/submissions" />
      <main>
        <Suspense>
          <SubmissionsScreen />
        </Suspense>
      </main>
    </div>
  );
}
