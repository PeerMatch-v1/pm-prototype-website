import { z } from "zod";
import { createSubmission, listSubmissions } from "@/backend/recommendations";
import { newSubmission, type NewSubmissionResponse, type SubmissionsResponse } from "@/contract/submissions";
import { refuse } from "../refuse";
import { notSignedIn, signedInUser } from "../signed-in-user";
import { submissionFailed } from "./refusals";

export async function GET() {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const body: SubmissionsResponse = { submissions: await listSubmissions(userId) };
  return Response.json(body);
}

export async function POST(request: Request) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const submission = newSubmission.safeParse(await request.json().catch(() => undefined));
  if (!submission.success) return refuse("invalid_request", z.prettifyError(submission.error));

  try {
    const body: NewSubmissionResponse = { id: await createSubmission(userId, submission.data) };
    return Response.json(body, { status: 201 });
  } catch (error) {
    return submissionFailed(error);
  }
}
