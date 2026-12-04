import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/frontend/app-header";
import { ArticlesScreen, Loading } from "@/frontend/articles/articles-screen";

export const metadata: Metadata = { title: "Articles" };

export default function ArticlesPage() {
  return (
    <div className="pm min-h-screen">
      <AppHeader />
      <main className="mx-auto grid max-w-[1100px] gap-6 px-6 py-12">
        <h1 className="pm-h1">Articles</h1>
        <Suspense fallback={<Loading />}>
          <ArticlesScreen />
        </Suspense>
      </main>
    </div>
  );
}
