import type { Metadata } from "next";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import { ArticlesNav } from "@/frontend/articles/articles-nav";
import { ArticlesScreen, Loading } from "@/frontend/articles/articles-screen";

export const metadata: Metadata = { title: "Articles" };

export default function ArticlesPage() {
  return (
    <div className="pm ar-page">
      <ArticlesNav />
      <main>
        <h1 className="sr-only">Articles</h1>
        <Suspense fallback={<Loading />}>
          <ArticlesScreen />
        </Suspense>
      </main>
    </div>
  );
}
