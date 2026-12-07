import { DailySubmissionLimitReached, EmbeddingFailed } from "@/backend/recommendations";
import { refuse } from "../refuse";

export const noSuchSubmission = () => refuse("not_found", "There is no such submission.");

/** Refuses when the daily submission limit is reached or the embedding failed, and throws any other error again. */
export function submissionFailed(error: unknown) {
  if (error instanceof DailySubmissionLimitReached) {
    return refuse("daily_submission_limit_reached", "You created every submission you can today. Try again tomorrow.");
  }
  return embeddingFailed(error);
}

/** Refuses when the embedding failed, and throws any other error again. */
export function embeddingFailed(error: unknown) {
  if (!(error instanceof EmbeddingFailed)) throw error;
  if (error.outOfCredits) {
    console.error("OpenRouter is out of credits.", error);
    return refuse("provider_quota_exceeded", "The service reached its usage limit. Try again later.");
  }
  console.error(error);
  return refuse("embedding_failed", "The submission couldn't be compared with the articles.");
}
