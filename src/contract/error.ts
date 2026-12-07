import { z } from "zod";

const errorCode = z.enum([
  "invalid_request",
  "not_signed_in",
  /** It doesn't exist, or belongs to someone else. */
  "not_found",
  "embedding_failed",
  /** The user sent every message they can today, in UTC. */
  "daily_limit_reached",
  /** The user created every submission they can today, in UTC. */
  "daily_submission_limit_reached",
  "model_failed",
  /** The sender wrote too many contact messages in the last hour. */
  "too_many_messages",
  /** OpenRouter is out of credits. Trying again can't help until they're topped up. */
  "provider_quota_exceeded",
]);

/** What every endpoint returns when it refuses a request. */
export const errorResponse = z.object({
  error: z.object({ code: errorCode, message: z.string() }),
});

export type ErrorCode = z.infer<typeof errorCode>;

export type ErrorResponse = z.infer<typeof errorResponse>;
