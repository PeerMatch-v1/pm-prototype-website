import { errorResponse, type ErrorCode } from "@/contract/error";
import { surveyEvent, type SurveyEvent } from "@/contract/surveys";

/** How a question ended: answered, refused before the model was called, or broken off. */
export type Ending = { status: "answered" } | { status: "refused"; code?: ErrorCode } | { status: "broken" };

/** Sends a question, and hands over each event of the answer as it arrives. */
export async function streamAnswer(path: string, data: unknown, onEvent: (event: SurveyEvent) => void): Promise<Ending> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok || !response.body) {
      const json = await response.json().catch(() => undefined);
      return { status: "refused", code: errorResponse.safeParse(json).data?.error.code };
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let ended = false;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines.filter((line) => line.trim())) {
        const event = surveyEvent.parse(JSON.parse(line));
        ended ||= event.type === "done" || event.type === "failed";
        onEvent(event);
      }
    }
    return ended ? { status: "answered" } : { status: "broken" };
  } catch {
    return { status: "broken" };
  }
}
