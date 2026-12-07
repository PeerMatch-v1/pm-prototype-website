/** How deep to look through an error's causes. */
const MOST_CAUSES = 5;

/** The HTTP status of an error from an AI client, if it has one. */
function statusOf(error: object): number | undefined {
  // The OpenAI client, used for embeddings, sets `status`; @langchain/openrouter sets `statusCode`.
  const { status, statusCode, response } = error as { status?: unknown; statusCode?: unknown; response?: { status?: unknown } };
  const found = [status, statusCode, response?.status].find((value) => value !== undefined);
  return found === undefined ? undefined : Number(found);
}

/**
 * Whether OpenRouter refused a call because the account is out of credits (HTTP 402).
 * Looks through the error's causes, since the domains wrap the clients' errors.
 * Retrying can't help: LangChain doesn't retry a 402.
 */
export function isOutOfCredits(error: unknown): boolean {
  let current = error;
  for (let depth = 0; depth <= MOST_CAUSES && current && typeof current === "object"; depth++) {
    if (statusOf(current) === 402) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
