import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/frontend/app-header";
import "@/frontend/prototype-reviewers/prototype.css";
import { Prototype } from "@/frontend/prototype-reviewers/prototype";

// PROTOTYPE, throw away. Four layouts for the recommendations of a submission,
// switchable with ?variant=A..D. Not served in production.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="pm pr-page">
      <AppHeader />
      <Suspense>
        <Prototype />
      </Suspense>
    </div>
  );
}
