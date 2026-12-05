import { z } from "zod";
import { createSubmission, EmbeddingFailed } from "@/backend/recommendations";
import { newSubmission, type NewSubmissionResponse } from "@/contract/submissions";
import { refuse } from "../refuse";
import { notSignedIn, signedInUser } from "../signed-in-user";

export async function POST(request: Request) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const submission = newSubmission.safeParse(await request.json().catch(() => undefined));
  if (!submission.success) return refuse("invalid_request", z.prettifyError(submission.error));

  try {
    const body: NewSubmissionResponse = { id: await createSubmission(userId, submission.data) };
    return Response.json(body, { status: 201 });
  } catch (error) {
    if (!(error instanceof EmbeddingFailed)) throw error;
    console.error(error);
    return refuse("embedding_failed", "The submission couldn't be compared with the articles.");
  }
}
