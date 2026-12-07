import type { Metadata } from "next";
import { Suspense } from "react";
import "@/frontend/articles/articles.css";
import "@/frontend/contact/contact.css";
import { AppNav } from "@/frontend/app-nav";
import { ContactScreen } from "@/frontend/contact/contact-screen";

export const metadata: Metadata = {
  title: "Contact",
  description: "Ask the PeerMatch team a question, report a problem, or share feedback.",
};

export default function ContactPage() {
  return (
    <div className="pm ar-page">
      <AppNav />
      <main>
        <Suspense>
          <ContactScreen />
        </Suspense>
      </main>
    </div>
  );
}
