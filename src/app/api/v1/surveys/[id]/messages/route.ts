import { z } from "zod";
import { askSurvey } from "@/backend/assistant";
import { newSurveyMessage } from "@/contract/surveys";
import { refuse } from "../../../refuse";
import { notSignedIn, signedInUser } from "../../../signed-in-user";
import { answer, noSuchSurvey } from "../../answer";

/** Asks a question in a survey, and streams the answer. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/surveys/[id]/messages">) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return noSuchSurvey();
  const message = newSurveyMessage.safeParse(await request.json().catch(() => undefined));
  if (!message.success) return refuse("invalid_request", z.prettifyError(message.error));

  return answer(await askSurvey(userId, id.data, message.data.question));
}
