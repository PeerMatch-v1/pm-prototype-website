import type { Metadata } from "next";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import "@/frontend/submissions/submissions.css";
import "@/frontend/surveys/surveys.css";
import { AppNav } from "@/frontend/app-nav";
import { SurveysScreen } from "@/frontend/surveys/surveys-screen";

export const metadata: Metadata = { title: "Surveys" };

export default function SurveysPage() {
  return (
    <div className="pm ar-page su-page">
      <AppNav current="/surveys" />
      <main>
        <Suspense>
          <SurveysScreen />
        </Suspense>
      </main>
    </div>
  );
}
