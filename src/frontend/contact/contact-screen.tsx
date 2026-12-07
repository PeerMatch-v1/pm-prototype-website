"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { z } from "zod";
import {
  CONTACT_CATEGORIES,
  contactContext,
  contactMessage,
  contactResponse,
  type ContactCategory,
  type ContactContext,
} from "@/contract/contact";
import type { ErrorCode } from "@/contract/error";
import { authClient } from "@/frontend/account/auth-client";
import { postToApi } from "@/frontend/use-api";

const LABELS: Record<ContactCategory, string> = {
  question: "A question",
  problem: "Something broke",
  feedback: "Feedback or an idea",
};

type Draft = { name: string; email: string; category: ContactCategory; message: string };
type Errors = Partial<Record<keyof Draft, string[]>>;

/** Where the user came from, read from the address. Anything invalid is left out. */
function contextFrom(params: URLSearchParams): ContactContext {
  const raw = {
    page: params.get("from") ?? undefined,
    submissionId: params.get("submission") ?? undefined,
    surveyId: params.get("survey") ?? undefined,
  };
  const valid = Object.entries(raw).filter(([key, value]) => contactContext.shape[key as keyof ContactContext].safeParse(value).success);
  return Object.fromEntries(valid);
}

const categoryFrom = (value: string | null) => CONTACT_CATEGORIES.find((category) => category === value) ?? "question";

/** A form that sends the team a message, with where the user came from attached. */
export function ContactScreen() {
  const params = useSearchParams();
  const context = contextFrom(params);
  const [sent, setSent] = useState(false);

  return (
    <section className="ct-screen">
      <h1 className="pm-h2">Contact us</h1>
      {sent ? (
        <div className="pm-note pm-note--ok" role="status">
          <b>Thanks, your message was sent.</b>
          <span>We read every message and answer by email, usually within a few days.</span>
          <Link href={context.page ?? "/"}>Go back</Link>
        </div>
      ) : (
        <>
          <p className="ct-lede">Ask a question, tell us what went wrong, or share an idea. We answer by email.</p>
          <ContactForm context={context} category={categoryFrom(params.get("category"))} onSent={() => setSent(true)} />
        </>
      )}
    </section>
  );
}

type FormProps = { context: ContactContext; category: ContactCategory; onSent: () => void };

function ContactForm({ context, category, onSent }: FormProps) {
  const { data: session } = authClient.useSession();
  // Filled from the session the first time it loads, then left to the user.
  const [draft, setDraft] = useState<Draft>({ name: "", email: "", category, message: "" });
  const [prefilled, setPrefilled] = useState(false);
  if (session && !prefilled) {
    setPrefilled(true);
    setDraft({ ...draft, name: draft.name || session.user.name, email: draft.email || session.user.email });
  }
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<{ code?: ErrorCode }>();

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = contactMessage.safeParse({ ...draft, context, website });
    const invalid: Errors = message.error ? z.flattenError(message.error).fieldErrors : {};
    setErrors(invalid);
    setFailure(undefined);
    if (!message.success) {
      const first = Object.keys(invalid)[0];
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setSending(true);
    const answer = await postToApi("/api/v1/contact", message.data, contactResponse);
    setSending(false);
    if (answer.status === "loaded") onSent();
    else setFailure(answer);
  }

  const field = (name: keyof Draft) => ({
    id: name,
    name,
    className: "pm-input",
    value: draft[name],
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] && `${name}-error`,
    onChange: (event: { target: { value: string } }) => setDraft({ ...draft, [name]: event.target.value }),
  });

  return (
    <form className="ct-form" onSubmit={send} noValidate>
      <div className="ct-form__pair">
        <Field name="name" label="Your name" errors={errors}>
          <input {...field("name")} autoComplete="name" />
        </Field>
        <Field name="email" label="Your email, for our answer" errors={errors}>
          <input {...field("email")} type="email" autoComplete="email" />
        </Field>
      </div>
      <Field name="category" label="What is it about?" errors={errors}>
        <select {...field("category")}>
          {CONTACT_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {LABELS[value]}
            </option>
          ))}
        </select>
      </Field>
      <Field name="message" label="Message" errors={errors}>
        <textarea {...field("message")} rows={8} />
      </Field>
      {/* People never see this field. Bots fill it in, and their messages are dropped. */}
      <div className="ct-form__trap" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
      </div>
      {(context.submissionId || context.surveyId) && (
        <p className="ct-form__context">
          We&apos;ll see which {context.submissionId ? "submission" : "survey"} you were on, so you don&apos;t have to
          describe it.
        </p>
      )}
      {failure && <SendFailed code={failure.code} />}
      <button type="submit" className={sending ? "pm-btn pm-btn--hard is-busy" : "pm-btn pm-btn--hard"} disabled={sending}>
        {sending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

function SendFailed({ code }: { code?: ErrorCode }) {
  return (
    <p className="pm-note pm-note--warn" role="alert">
      {code === "too_many_messages"
        ? "You sent several messages in the last hour. Try again later."
        : "The message couldn't be sent. Try again in a moment."}
    </p>
  );
}

function Field(props: { name: keyof Draft; label: string; errors: Errors; children: ReactNode }) {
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
