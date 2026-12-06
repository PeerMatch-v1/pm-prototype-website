import { connection } from "next/server";
import { dailyLimit } from "@/backend/assistant";
import type { DailyLimitResponse } from "@/contract/surveys";
import { notSignedIn, signedInUser } from "../signed-in-user";

/** How many messages the user sent today, in UTC, and how many are left. */
export async function GET() {
  // The answer is the user's own, and changes with every message.
  await connection();
  const userId = await signedInUser();
  if (!userId) return notSignedIn();

  const body: DailyLimitResponse = await dailyLimit(userId);
  return Response.json(body);
}
