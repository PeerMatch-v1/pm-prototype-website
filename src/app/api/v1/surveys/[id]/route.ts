import { z } from "zod";
import { changeSettings, deleteSurvey, openSurvey } from "@/backend/assistant";
import { surveySettings, type SurveyResponse, type SurveySettings } from "@/contract/surveys";
import { refuse } from "../../refuse";
import { notSignedIn, signedInUser } from "../../signed-in-user";
import { noSuchSurvey, unknownFields } from "../answer";

type Context = RouteContext<"/api/v1/surveys/[id]">;

const idOf = async ({ params }: Context) => z.uuid().safeParse((await params).id).data;

export async function GET(_request: Request, context: Context) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const id = await idOf(context);
  const body: SurveyResponse | undefined = id ? await openSurvey(userId, id) : undefined;
  return body ? Response.json(body) : noSuchSurvey();
}

/** Changes the settings later questions search with. */
export async function PATCH(request: Request, context: Context) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const id = await idOf(context);
  if (!id) return noSuchSurvey();
  const settings = surveySettings.safeParse(await request.json().catch(() => undefined));
  if (!settings.success) return refuse("invalid_request", z.prettifyError(settings.error));

  const changed = await changeSettings(userId, id, settings.data);
  if ("settings" in changed) {
    const body: SurveySettings = changed.settings;
    return Response.json(body);
  }
  return changed.refused === "unknown_fields" ? unknownFields(changed.fields) : noSuchSurvey();
}

export async function DELETE(_request: Request, context: Context) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const id = await idOf(context);
  return id && (await deleteSurvey(userId, id)) ? new Response(null, { status: 204 }) : noSuchSurvey();
}
