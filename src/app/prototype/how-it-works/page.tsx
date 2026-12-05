// PROTOTYPE: throwaway route. Three variants of the How it works page (issue #33), switchable with ?variant=.
import type { Metadata } from "next";
import { Suspense } from "react";
import "@xyflow/react/dist/style.css";
import "@/frontend/articles/articles.css";
import "@/frontend/how-it-works/prototype/how-it-works-prototype.css";
import { AppNav } from "@/frontend/app-nav";
import { HowItWorksPrototype } from "@/frontend/how-it-works/prototype/how-it-works-prototype";

export const metadata: Metadata = { title: "How it works (prototype)" };

export default function HowItWorksPrototypePage() {
  return (
    <div className="pm ar-page hw-page">
      <AppNav />
      <main>
        <Suspense>
          <HowItWorksPrototype />
        </Suspense>
      </main>
    </div>
  );
}
