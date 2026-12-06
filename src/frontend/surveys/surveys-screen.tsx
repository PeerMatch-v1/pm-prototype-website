"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  dailyLimitResponse,
  surveyResponse,
  surveysResponse,
  type DailyLimitResponse,
  type SurveyResponse,
} from "@/contract/surveys";
import { SignedIn } from "@/frontend/account/signed-in";
import { LoadFailed } from "@/frontend/articles/load-failed";
import { useApi } from "@/frontend/use-api";
import { Conversation } from "./conversation";

export function SurveysScreen() {
  return (
    <SignedIn why="Sign in to ask the corpus.">
      <Surveys />
    </SignedIn>
  );
}

const day = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function Surveys() {
  const router = useRouter();
  const openId = useSearchParams().get("survey");
  const list = useApi("/api/v1/surveys", surveysResponse);
  const limit = useApi("/api/v1/daily-limit", dailyLimitResponse);
  // Surveys just answered, so that they show without loading again.
  const [answered, setAnswered] = useState<ReadonlyMap<string, SurveyResponse>>(new Map());
  const [deleting, setDeleting] = useState(false);

  if (list.result.status === "loading") {
    return (
      <p className="ar-none" role="status">
        Loading surveys…
      </p>
    );
  }
  if (list.result.status === "failed") return <LoadFailed what="Your surveys" retry={list.retry} />;
  const { surveys, fields } = list.result.body;
  const usage: DailyLimitResponse | undefined = limit.result.status === "loaded" ? limit.result.body : undefined;

  function onAnswered(survey: SurveyResponse) {
    setAnswered(new Map(answered).set(survey.id, survey));
    list.refresh();
    limit.refresh();
    if (survey.id !== openId) router.replace(`/surveys?survey=${survey.id}`, { scroll: false });
  }

  function onLimitReached() {
    if (usage) limit.replace({ ...usage, used: usage.limit, left: 0 });
  }

  async function remove(id: string) {
    setDeleting(true);
    const response = await fetch(`/api/v1/surveys/${id}`, { method: "DELETE" }).catch(() => undefined);
    setDeleting(false);
    if (!response?.ok && response?.status !== 404) return;
    list.replace({ fields, surveys: surveys.filter((survey) => survey.id !== id) });
    router.push("/surveys");
  }

  const conversation = { fields, limit: usage, onAnswered, onLimitReached };
  return (
    <section className="sv-desk">
      <aside className="sv-list" aria-label="Your surveys">
        <header>
          <h1>Surveys</h1>
          <button type="button" className="pm-btn pm-btn--small" onClick={() => router.push("/surveys")}>
            New survey
          </button>
        </header>
        {surveys.length === 0 ? (
          <p className="sv-list__none">Your surveys show here once you ask a first question.</p>
        ) : (
          <ul>
            {surveys.map(({ id, title, createdAt }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={id === openId ? "page" : undefined}
                  onClick={() => router.push(`/surveys?survey=${id}`)}
                >
                  <b>{title}</b>
                  <time dateTime={createdAt}>{day.format(new Date(createdAt))}</time>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <div className="sv-open">
        {openId ? (
          <OpenSurvey
            key={openId}
            id={openId}
            seed={answered.get(openId)}
            deleting={deleting}
            onDelete={() => remove(openId)}
            {...conversation}
          />
        ) : (
          <>
            <header className="sv-open__head">
              <h2>New survey</h2>
            </header>
            <Conversation key="new" survey={null} {...conversation} />
          </>
        )}
      </div>
    </section>
  );
}

type OpenProps = Omit<Parameters<typeof Conversation>[0], "survey"> & {
  id: string;
  seed?: SurveyResponse;
  deleting: boolean;
  onDelete: () => void;
};

function OpenSurvey({ seed, ...props }: OpenProps) {
  if (seed) return <Survey survey={seed} {...props} />;
  return <LoadSurvey {...props} />;
}

function LoadSurvey(props: Omit<OpenProps, "seed">) {
  const { result, retry } = useApi(`/api/v1/surveys/${props.id}`, surveyResponse);
  if (result.status === "loading") {
    return (
      <p className="ar-none" role="status">
        Loading the survey…
      </p>
    );
  }
  if (result.status === "loaded") return <Survey survey={result.body} {...props} />;
  if (result.code === "not_found") return <p className="ar-none">You have no such survey.</p>;
  return <LoadFailed what="The survey" retry={retry} />;
}

function Survey({ survey, deleting, onDelete, ...props }: Omit<OpenProps, "seed"> & { survey: SurveyResponse }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <header className="sv-open__head">
        <h2>{survey.title}</h2>
        {confirming ? (
          <span className="sv-open__confirm" role="group" aria-label="Delete this survey?">
            Delete it with its messages?
            <button type="button" className={deleting ? "pm-btn pm-btn--small pm-btn--danger is-busy" : "pm-btn pm-btn--small pm-btn--danger"} disabled={deleting} onClick={onDelete}>
              Delete
            </button>
            <button type="button" className="pm-btn pm-btn--small pm-btn--quiet" onClick={() => setConfirming(false)}>
              Keep
            </button>
          </span>
        ) : (
          <button type="button" className="pm-btn pm-btn--small pm-btn--second" onClick={() => setConfirming(true)}>
            Delete
          </button>
        )}
      </header>
      <Conversation survey={survey} {...props} />
    </>
  );
}
