import * as corpus from "../corpus";
import { embeddings } from "../kernel/ai";
import { createCreateSubmission } from "./create-submission";
import { createOpenSubmission } from "./open-submission";
import { recommendationsRepository as repository } from "./repository";

export { EmbeddingFailed } from "./embed";
export const createSubmission = createCreateSubmission({ repository, corpus, embeddings });
export const openSubmission = createOpenSubmission({ repository, corpus });
