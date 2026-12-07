import { useState, type FormEvent } from "react";
import type { ErrorCode } from "@/contract/error";
import { submissionResponse, type SubmissionResponse } from "@/contract/submissions";
import { postToApi } from "@/frontend/use-api";
import { Failure } from "./failure";
import { OptionFields } from "./option-fields";

type Props = { submission: SubmissionResponse; onRun: (submission: SubmissionResponse) => void };

/** Gets a new shortlist for the submission, with the same or other options. */
export function RunAgain({ submission, onRun }: Props) {
  const [options, setOptions] = useState(submission.options);
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<{ code?: ErrorCode }>();

  async function run(event: FormEvent) {
    event.preventDefault();
    setRunning(true);
    setFailure(undefined);
    const answer = await postToApi(`/api/v1/submissions/${submission.id}/run`, options, submissionResponse);
    setRunning(false);
    if (answer.status === "loaded") onRun(answer.body);
    else setFailure(answer);
  }

  return (
    <form className="su-run" onSubmit={run}>
      <OptionFields options={options} onChange={setOptions} />
      {failure && <Failure code={failure.code} submissionId={submission.id} />}
      <button type="submit" className={running ? "pm-btn is-busy" : "pm-btn"} disabled={running}>
        {running ? "Finding reviewers…" : "Run again"}
      </button>
    </form>
  );
}
