import { auth } from "@/backend/kernel/auth";
import { refuse } from "./refuse";

/** The id of the user calling an endpoint, when they are signed in. */
export async function signedInUser() {
  const { data } = await auth.getSession();
  return data?.user.id;
}

export const notSignedIn = () => refuse("not_signed_in", "Sign in first.");
