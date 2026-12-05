import type { Metadata } from "next";
import "@xyflow/react/dist/style.css";
import "@/frontend/articles/articles.css";
import { AppNav } from "@/frontend/app-nav";
import { HowItWorksPage } from "@/frontend/how-it-works/how-it-works-page";

export const metadata: Metadata = {
  title: "How it works",
  description: "How the PeerMatch prototype is built: its architecture, tech stack, decisions and workflow.",
};

export default function HowItWorks() {
  return (
    <div className="pm ar-page hw-page">
      <AppNav current="/how-it-works" />
      <main>
        <HowItWorksPage />
      </main>
    </div>
  );
}
