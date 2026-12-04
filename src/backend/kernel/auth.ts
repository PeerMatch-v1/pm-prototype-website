import { createNeonAuth } from "@neon/auth/next/server";
import { env } from "./env";

/** Sign-in. `auth.getSession()` tells an endpoint who is calling it. */
export const auth = createNeonAuth({
  baseUrl: env.NEON_AUTH_BASE_URL,
  cookies: { secret: env.NEON_AUTH_COOKIE_SECRET },
});
