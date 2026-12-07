"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ErrorCode } from "@/contract/error";
import {
  DEFAULT_SURVEY_SETTINGS,
  type CitedArticle,
  type DailyLimitResponse,
  type SurveyMessage,
  type SurveyResponse,
  type SurveySettings,
} from "@/contract/surveys";
import { ReportProblem } from "@/frontend/contact/report-problem";
import { AnswerText, CitedArticles } from "./answer";
import { SettingsPanel } from "./settings-panel";
import { streamAnswer } from "./stream-answer";

type Pending = { question: string; query: string | null; text: string; citations: CitedArticle[] };
type Problem = { question: string; code?: ErrorCode | "settings_not_saved" };

type Props = {
  /** Null for a survey that isn't started yet. */
  survey: SurveyResponse | null;
  fields: string[];
  limit?: DailyLimitResponse;
  /** The survey with the new answer saved. */
  onAnswered: (survey: SurveyResponse) => void;
  /** The question was refused because no messages are left today. */
  onLimitReached: () => void;
};

const SAVE_SETTINGS_AFTER = 400;

const canSave = ({ yearFrom, yearTo }: SurveySettings) => yearFrom === null || yearTo === null || yearFrom <= yearTo;

/** A survey's messages, the answer being written, and the question box with the settings above it. */
export function Conversation({ survey, fields, limit, onAnswered, onLimitReached }: Props) {
  const [messages, setMessages] = useState<SurveyMessage[]>(survey?.messages ?? []);
  const [settings, setSettings] = useState<SurveySettings>(survey?.settings ?? DEFAULT_SURVEY_SETTINGS);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const saved = useRef(survey?.settings);

  /** Saves the settings of a saved survey when they changed. False when that failed. */
  async function saveSettings() {
    if (!survey || JSON.stringify(settings) === JSON.stringify(saved.current)) return true;
    const response = await fetch(`/api/v1/surveys/${survey.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    }).catch(() => undefined);
    if (response?.ok) saved.current = settings;
    return response?.ok ?? false;
  }

  // The settings are saved as they change, and again before a question, so it searches with them.
  useEffect(() => {
    if (!survey || !canSave(settings)) return;
    const timer = setTimeout(saveSettings, SAVE_SETTINGS_AFTER);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, pending?.text.length, pending?.citations.length]);

  const busy = pending !== null;
  const limitReached = limit?.left === 0;

  async function ask(question: string) {
    if (busy || !question.trim() || !canSave(settings)) return;
    setProblem(null);
    setDraft("");
    let answer: Pending = { question, query: null, text: "", citations: [] };
    let savedIn: string | undefined;
    let failed: ErrorCode | undefined;
    setPending(answer);

    if (!(await saveSettings())) {
      setPending(null);
      setDraft(question);
      setProblem({ question, code: "settings_not_saved" });
      return;
    }
    const ending = await streamAnswer(
      survey ? `/api/v1/surveys/${survey.id}/messages` : "/api/v1/surveys",
      survey ? { question } : { question, settings },
      (event) => {
        if (event.type === "query") answer = { ...answer, query: event.query };
        else if (event.type === "text") answer = { ...answer, text: answer.text + event.delta };
        else if (event.type === "citations") answer = { ...answer, citations: event.articles };
        else if (event.type === "done") savedIn = event.surveyId;
        else failed = event.code;
        setPending(answer);
      },
    );
    setPending(null);

    if (ending.status === "answered" && savedIn) {
      const asked: SurveyMessage[] = [
        ...messages,
        { id: -messages.length - 1, role: "user", content: question.trim(), searchQuery: null, citations: [] },
        { id: -messages.length - 2, role: "assistant", content: answer.text, searchQuery: answer.query, citations: answer.citations },
      ];
      setMessages(asked);
      onAnswered({
        id: savedIn,
        title: survey?.title ?? question.trim(),
        createdAt: survey?.createdAt ?? new Date().toISOString(),
        settings,
        messages: asked,
      });
      return;
    }
    setDraft(question);
    const code = ending.status === "refused" ? ending.code : failed;
    if (code === "daily_limit_reached") onLimitReached();
    setProblem({ question, code });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(draft);
  }

  return (
    <div className="sv-conversation">
      <div className="sv-messages" aria-live="polite">
        {messages.length === 0 && !pending && <Welcome />}
        {messages.map((message) =>
          message.role === "user" ? (
            <Question key={message.id} text={message.content} />
          ) : (
            <Answer key={message.id} query={message.searchQuery} text={message.content} citations={message.citations} />
          ),
        )}
        {pending && (
          <>
            <Question text={pending.question} />
            <Answer query={pending.query} text={pending.text} citations={pending.citations} writing />
          </>
        )}
        {problem && (
          <ProblemNote problem={problem} onRetry={() => ask(problem.question)} limitReached={limitReached} surveyId={survey?.id} />
        )}
        <div ref={end} />
      </div>
      <footer className="sv-ask">
        <SettingsPanel settings={settings} fields={fields} onChange={setSettings} />
        {limitReached ? (
          <p className="pm-note pm-note--warn" role="status">
            You sent all {limit.limit} messages you can today. Try again tomorrow.
          </p>
        ) : (
          <form className="sv-ask__form" onSubmit={submit}>
            <label className="sv-visually-hidden" htmlFor="sv-question">
              Your question
            </label>
            <textarea
              id="sv-question"
              className="pm-input"
              rows={2}
              maxLength={2000}
              placeholder={
                messages.length === 0
                  ? "What is there on thermodynamics in petroleum engineering?"
                  : "Ask a follow-up, such as “and for offshore wells?”"
              }
              value={draft}
              disabled={busy}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  ask(draft);
                }
              }}
            />
            <button type="submit" className={busy ? "pm-btn is-busy" : "pm-btn"} disabled={busy || !draft.trim()}>
              {busy ? "Answering" : "Ask"}
            </button>
          </form>
        )}
        {limit && !limitReached && (
          <p className="sv-ask__left">
            {limit.left} of {limit.limit} messages left today
          </p>
        )}
      </footer>
    </div>
  );
}

function Welcome() {
  return (
    <div className="sv-welcome">
      <h2>Ask the corpus</h2>
      <p>
        Ask about a subject in your own words. The model searches this prototype&apos;s articles, answers from the closest
        ones, and cites them. It knows only the corpus: titles, abstracts and their details, not the wider literature.
      </p>
    </div>
  );
}

function Question({ text }: { text: string }) {
  return <p className="sv-question">{text}</p>;
}

type AnswerProps = { query: string | null; text: string; citations: CitedArticle[]; writing?: boolean };

function Answer({ query, text, citations, writing = false }: AnswerProps) {
  return (
    <article className="sv-answer" aria-busy={writing}>
      {query && (
        <p className="sv-answer__query">
          Searched for <q>{query}</q>
        </p>
      )}
      {text ? <AnswerText content={text} citations={citations} /> : writing && <p className="sv-answer__wait">Searching the corpus…</p>}
      <CitedArticles articles={citations} />
    </article>
  );
}

type ProblemProps = { problem: Problem; onRetry: () => void; limitReached: boolean; surveyId?: string };

function ProblemNote({ problem, onRetry, limitReached, surveyId }: ProblemProps) {
  if (problem.code === "daily_limit_reached" || limitReached) return null;
  if (problem.code === "not_signed_in") {
    return (
      <p className="pm-note pm-note--warn" role="alert">
        <span>
          You&apos;re no longer signed in.{" "}
          <a href="/sign-in" target="_blank">
            Sign in
          </a>{" "}
          in another tab, then try again here.
        </span>
      </p>
    );
  }
  if (problem.code === "not_found") {
    return (
      <p className="pm-note pm-note--warn" role="alert">
        This survey no longer exists. Start a new one.
      </p>
    );
  }
  if (problem.code === "provider_quota_exceeded") {
    return (
      <p className="pm-note pm-note--warn" role="alert">
        PeerMatch reached its usage limit for the AI service, so it can&apos;t answer right now. Try again later. Nothing
        was saved, and it didn&apos;t count against today&apos;s messages.
      </p>
    );
  }
  const what =
    problem.code === "settings_not_saved"
      ? "The settings couldn't be saved, so the question wasn't sent."
      : problem.code === "embedding_failed"
      ? "The search of the corpus failed."
      : problem.code === "invalid_request"
        ? "The question couldn't be sent."
        : "The answer couldn't be written.";
  return (
    <div className="pm-note pm-note--warn sv-problem" role="alert">
      <span>
        {what} Nothing was saved, and it didn&apos;t count against today&apos;s messages. If it keeps failing,{" "}
        <ReportProblem surveyId={surveyId} />.
      </span>
      <button type="button" className="pm-btn pm-btn--small pm-btn--second" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
