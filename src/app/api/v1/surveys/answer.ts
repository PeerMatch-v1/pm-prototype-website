import type { Asked } from "@/backend/assistant";
import type { SurveyEvent } from "@/contract/surveys";
import { refuse } from "../refuse";

export const noSuchSurvey = () => refuse("not_found", "There is no such survey.");

/** Refuses settings that name fields the corpus doesn't have. */
export const unknownFields = (fields: string[]) =>
  refuse("invalid_request", `The corpus has no field named ${fields.map((field) => JSON.stringify(field)).join(", ")}.`);

/** Streams an answer as newline-delimited JSON, or refuses the question. */
export function answer(asked: Asked) {
  if ("refused" in asked) {
    if (asked.refused === "not_found") return noSuchSurvey();
    if (asked.refused === "unknown_fields") return unknownFields(asked.fields);
    return refuse("daily_limit_reached", "You sent every message you can today. Try again tomorrow.");
  }

  const encoder = new TextEncoder();
  const iterator = asked.events[Symbol.asyncIterator]();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await iterator.next();
        if (done) return controller.close();
        const event: SurveyEvent = value;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      } catch (error) {
        // The answer is lost, and nothing was saved after what was sent.
        console.error(error);
        const event: SurveyEvent = { type: "failed", code: "model_failed" };
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        controller.close();
      }
    },
    async cancel() {
      await iterator.return?.();
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
