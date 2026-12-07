import { z } from "zod";
import { sendMessage } from "@/backend/contact";
import { contactMessage, type ContactResponse } from "@/contract/contact";
import { refuse } from "../refuse";
import { signedInUser } from "../signed-in-user";

/** The caller's IP address, which Vercel puts first in this header. */
const ipOf = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

/** Sends a message to the team. Anyone can, signed in or not. */
export async function POST(request: Request) {
  const written = contactMessage.safeParse(await request.json().catch(() => undefined));
  if (!written.success) return refuse("invalid_request", z.prettifyError(written.error));

  const userId = await signedInUser();
  const result = await sendMessage(written.data, userId ? { userId } : { ip: ipOf(request) });
  if ("refused" in result) {
    return refuse("too_many_messages", "You sent several messages in the last hour. Try again later.");
  }

  const body: ContactResponse = result;
  return Response.json(body);
}
