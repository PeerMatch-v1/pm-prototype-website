import type { ErrorCode, ErrorResponse } from "@/contract/error";

const STATUSES: Record<ErrorCode, number> = {
  invalid_request: 400,
  not_signed_in: 401,
  not_found: 404,
  embedding_failed: 502,
};

export function refuse(code: ErrorCode, message: string) {
  const body: ErrorResponse = { error: { code, message } };
  return Response.json(body, { status: STATUSES[code] });
}
