import { z } from "zod";

/** What every endpoint returns when it refuses a request. */
export const errorResponse = z.object({
  error: z.object({ code: z.enum(["invalid_request"]), message: z.string() }),
});

export type ErrorResponse = z.infer<typeof errorResponse>;
