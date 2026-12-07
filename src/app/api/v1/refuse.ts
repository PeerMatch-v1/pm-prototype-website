import type { ErrorCode, ErrorResponse } from "@/contract/error";

const STATUSES: Record<ErrorCode, number> = {
  invalid_request: 400,
  not_signed_in: 401,
  not_found: 404,
  embedding_failed: 502,
  daily_limit_reached: 429,
  daily_submission_limit_reached: 429,
  model_failed: 502,
  too_many_messages: 429,
  provider_quota_exceeded: 503,
};

export function refuse(code: ErrorCode, message: string) {
  const body: ErrorResponse = { error: { code, message } };
  return Response.json(body, { status: STATUSES[code] });
}
