import * as corpus from "../corpus";
import { embeddings } from "../kernel/ai";
import { createCreateSubmission } from "./create-submission";
import { createOpenSubmission } from "./open-submission";
import { recommendationsRepository as repository } from "./repository";
import { createRunSubmission } from "./run-submission";

export { DailySubmissionLimitReached } from "./create-submission";
export { EmbeddingFailed } from "./embed";
export { describeMatch } from "./match";
export const createSubmission = createCreateSubmission({ repository, corpus, embeddings, clock: () => new Date() });
export const openSubmission = createOpenSubmission({ repository, corpus });
export const runSubmission = createRunSubmission({ repository, corpus, embeddings });
export const listSubmissions = repository.list;
