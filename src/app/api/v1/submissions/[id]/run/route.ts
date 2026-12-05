import { z } from "zod";
import { runSubmission } from "@/backend/recommendations";
import { options, type SubmissionResponse } from "@/contract/submissions";
import { refuse } from "../../../refuse";
import { notSignedIn, signedInUser } from "../../../signed-in-user";
import { embeddingFailed, noSuchSubmission } from "../../refusals";

export async function POST(request: Request, { params }: RouteContext<"/api/v1/submissions/[id]/run">) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return noSuchSubmission();
  const chosen = options.safeParse(await request.json().catch(() => undefined));
  if (!chosen.success) return refuse("invalid_request", z.prettifyError(chosen.error));

  try {
    const body: SubmissionResponse | undefined = await runSubmission(userId, id.data, chosen.data);
    return body ? Response.json(body) : noSuchSubmission();
  } catch (error) {
    return embeddingFailed(error);
  }
}
