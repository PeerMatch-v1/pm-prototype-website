import { z } from "zod";
import type { ErrorResponse } from "@/contract/error";

export function invalidRequest(error: z.ZodError) {
  const body: ErrorResponse = { error: { code: "invalid_request", message: z.prettifyError(error) } };
  return Response.json(body, { status: 400 });
}
