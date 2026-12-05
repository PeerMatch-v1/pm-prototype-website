import { z } from "zod";
import { openSubmission } from "@/backend/recommendations";
import type { SubmissionResponse } from "@/contract/submissions";
import { notSignedIn, signedInUser } from "../../signed-in-user";
import { noSuchSubmission } from "../refusals";

export async function GET(_request: Request, { params }: RouteContext<"/api/v1/submissions/[id]">) {
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const id = z.uuid().safeParse((await params).id);
  const body: SubmissionResponse | undefined = id.success ? await openSubmission(userId, id.data) : undefined;
  return body ? Response.json(body) : noSuchSubmission();
}
