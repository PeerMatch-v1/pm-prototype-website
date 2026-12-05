import { z } from "zod";

const errorCode = z.enum([
  "invalid_request",
  "not_signed_in",
  /** It doesn't exist, or belongs to someone else. */
  "not_found",
  "embedding_failed",
]);

/** What every endpoint returns when it refuses a request. */
export const errorResponse = z.object({
  error: z.object({ code: errorCode, message: z.string() }),
});

export type ErrorCode = z.infer<typeof errorCode>;

export type ErrorResponse = z.infer<typeof errorResponse>;
