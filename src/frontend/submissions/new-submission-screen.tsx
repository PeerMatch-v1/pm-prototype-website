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

/** The keywords in what the user typed, without repeats. */
const keywordsOf = (text: string) => [...new Set(text.split(/[,;\n]/).map((name) => name.trim()))].filter(Boolean);

/** What the API takes, from what the user typed. */
function submissionFrom({ keywords, authors, ...draft }: Draft) {
  return { ...draft, keywords: keywordsOf(keywords), authorIds: authors.map(({ id }) => id) };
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
    <form className="su-new" onSubmit={search} noValidate>
      <div className="su-new__form">
        <h1 className="pm-h2">New submission</h1>
        <Field name="title" label="Title" errors={errors}>
          <input {...field("title")} />
        </Field>
        <Field name="abstract" label="Abstract" errors={errors}>
          <textarea {...field("abstract")} rows={10} />
        </Field>
        <Field name="keywords" label="Keywords, separated by commas" errors={errors}>
          <input {...field("keywords")} />
        </Field>
        <hr />
        <AuthorPicker authors={draft.authors} onChange={(authors) => onChange({ ...draft, authors })} />
        <details className="su-new__settings">
          <summary>Search settings</summary>
          <OptionFields options={draft.options} onChange={(options) => onChange({ ...draft, options })} />
        </details>
      </div>
      <Summary draft={draft}>
        {failure && <Failure code={failure.code} />}
        <button
          type="submit"
          className={searching ? "pm-btn pm-btn--hard pm-btn--yellow is-busy" : "pm-btn pm-btn--hard pm-btn--yellow"}
          disabled={searching}
        >
          {searching ? "Finding reviewers…" : "Find reviewers →"}
        </button>
      </Summary>
    </form>
  );
}

const PREVIEW = 220;

/** What the search will use, filling in as the user types. */
function Summary({ draft, children }: { draft: Draft; children: ReactNode }) {
  const keywords = keywordsOf(draft.keywords);
  const abstract = draft.abstract.trim();
  const { articles, reviewersPerArticle, range } = draft.options;
  const authors = draft.authors.length;
  const checks = [
    { done: draft.title.trim() !== "", label: "Title" },
    { done: abstract !== "", label: "Abstract" },
    { done: keywords.length > 0, label: "At least one keyword" },
  ];

  return (
    <aside className="su-new__summary pm-on-ink" aria-label="What the search will use">
      <p className="su-new__eyebrow">What we&apos;ll search with</p>
      <h2>{draft.title.trim() || "Your manuscript"}</h2>
      <p className="su-new__abstract">
        {abstract
          ? abstract.length > PREVIEW
            ? `${abstract.slice(0, PREVIEW)}…`
            : abstract
          : "The abstract shows up here."}
      </p>
      <div className="su-new__keywords">
        {keywords.length ? (
          keywords.map((name) => <span key={name}>{name}</span>)
        ) : (
          <span className="is-empty">keywords</span>
        )}
      </div>
      <ul className="su-new__checks">
        {checks.map(({ done, label }) => (
          <li key={label} className={done ? "is-done" : undefined}>
            {label}
            <span className="sr-only">{done ? ": filled in" : ": missing"}</span>
          </li>
        ))}
        <li className="is-done">
          {authors
            ? `${authors} ${authors === 1 ? "author" : "authors"} and their co-authors left out`
            : "No authors to leave out"}
        </li>
      </ul>
      <p className="su-new__options">
        {articles} closest articles · up to {reviewersPerArticle} per article ·{" "}
        {range ? `within ${range.kilometers.toLocaleString("en")} km` : "anywhere"}
      </p>
      {children}
    </aside>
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
