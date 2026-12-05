"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { z } from "zod";
import type { Author } from "@/contract/authors";
import type { ErrorCode } from "@/contract/error";
import { DEFAULT_OPTIONS, newSubmission, newSubmissionResponse, type Options } from "@/contract/submissions";
import { SignedIn } from "@/frontend/account/signed-in";
import { postToApi } from "@/frontend/use-api";
import { AuthorPicker } from "./author-picker";
import { Failure } from "./failure";
import { OptionFields } from "./option-fields";

type Draft = { title: string; abstract: string; keywords: string; authors: Author[]; options: Options };
const EMPTY: Draft = { title: "", abstract: "", keywords: "", authors: [], options: DEFAULT_OPTIONS };

/** What the API takes, from what the user typed. */
function submissionFrom({ keywords, authors, ...draft }: Draft) {
  const names = keywords.split(/[,;\n]/).map((name) => name.trim());
  return { ...draft, keywords: [...new Set(names)].filter(Boolean), authorIds: authors.map(({ id }) => id) };
}

export function NewSubmissionScreen() {
  // Kept here, so that losing the session doesn't lose what the user typed.
  const [draft, setDraft] = useState(EMPTY);

  return (
    <SignedIn why="Sign in to get reviewers for a submission.">
      <SubmissionForm draft={draft} onChange={setDraft} />
    </SignedIn>
  );
}

type Errors = { title?: string[]; abstract?: string[]; keywords?: string[] };

function SubmissionForm({ draft, onChange }: { draft: Draft; onChange: (draft: Draft) => void }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [opening, startOpening] = useTransition();
  const searching = sending || opening;
  const [failure, setFailure] = useState<{ code?: ErrorCode }>();

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const submission = newSubmission.safeParse(submissionFrom(draft));
    const invalid: Errors = submission.error ? z.flattenError(submission.error).fieldErrors : {};
    setErrors(invalid);
    setFailure(undefined);
    if (!submission.success) {
      const first = Object.keys(invalid)[0];
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setSending(true);
    const answer = await postToApi("/api/v1/submissions", submission.data, newSubmissionResponse);
    setSending(false);
    if (answer.status === "failed") return setFailure(answer);
    startOpening(() => {
      router.push(`/submissions/${answer.body.id}`);
      // Next.js keeps this page for when the user comes back.
      onChange(EMPTY);
    });
  }

  const field = (name: keyof Errors) => ({
    id: name,
    name,
    className: "pm-input",
    value: draft[name],
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] && `${name}-error`,
    onChange: (event: { target: { value: string } }) => onChange({ ...draft, [name]: event.target.value }),
  });

  return (
    <form className="su-form" onSubmit={search} noValidate>
      <h1 className="pm-h2">New submission</h1>
      <Field name="title" label="Title" errors={errors}>
        <input {...field("title")} />
      </Field>
      <Field name="abstract" label="Abstract" errors={errors}>
        <textarea {...field("abstract")} rows={9} />
      </Field>
      <Field name="keywords" label="Keywords, separated by commas" errors={errors}>
        <input {...field("keywords")} />
      </Field>
      <AuthorPicker authors={draft.authors} onChange={(authors) => onChange({ ...draft, authors })} />
      <OptionFields options={draft.options} onChange={(options) => onChange({ ...draft, options })} />
      {failure && <Failure code={failure.code} />}
      <button type="submit" className={searching ? "pm-btn is-busy" : "pm-btn"} disabled={searching}>
        {searching ? "Finding reviewers…" : "Find reviewers"}
      </button>
    </form>
  );
}

function Field(props: { name: keyof Errors; label: string; errors: Errors; children: ReactNode }) {
  const [error] = props.errors[props.name] ?? [];
  return (
    <div className="pm-field">
      <label htmlFor={props.name}>{props.label}</label>
      {props.children}
      {error && (
        <p className="pm-error" id={`${props.name}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
