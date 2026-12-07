"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { submissionId?: string; surveyId?: string };

/** The address of the contact form, set to report a problem on this page. */
export function reportProblemHref(page: string, { submissionId, surveyId }: Props) {
  const params = new URLSearchParams({ category: "problem", from: page });
  if (submissionId) params.set("submission", submissionId);
  if (surveyId) params.set("survey", surveyId);
  return `/contact?${params}`;
}

/** Opens the contact form in another tab, with this page and what failed already filled in. */
export function ReportProblem(props: Props) {
  const page = usePathname();
  return (
    <Link href={reportProblemHref(page, props)} target="_blank">
      Report this problem
    </Link>
  );
}
