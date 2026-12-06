import { z } from "zod";
import { connection } from "next/server";
import { listSurveys, startSurvey } from "@/backend/assistant";
import { newSurvey, type SurveysResponse } from "@/contract/surveys";
import { refuse } from "../refuse";
import { notSignedIn, signedInUser } from "../signed-in-user";
import { answer } from "./answer";

export async function GET() {
  // The answer is the user's own, and changes with every message.
  await connection();
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const body: SurveysResponse = await listSurveys(userId);
  return Response.json(body);
}

/** Starts a survey with a first question, and streams the answer. */
export async function POST(request: Request) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const survey = newSurvey.safeParse(await request.json().catch(() => undefined));
  if (!survey.success) return refuse("invalid_request", z.prettifyError(survey.error));

  return answer(await startSurvey(userId, survey.data));
}
