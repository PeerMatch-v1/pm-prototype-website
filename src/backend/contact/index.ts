import { createHmac } from "node:crypto";
import { env } from "../kernel/env";
import { discordNotifier } from "./discord";
import { createContact } from "./messages";
import { contactRepository as repository } from "./repository";

export type { Sender, Written } from "./messages";

export const { sendMessage } = createContact({
  repository,
  notify: discordNotifier(env.DISCORD_CONTACT_WEBHOOK_URL),
  // Keyed with a secret, so the saved hash can't be reversed by trying every address.
  hashIp: (ip) => createHmac("sha256", env.NEON_AUTH_COOKIE_SECRET).update(ip).digest("hex"),
  clock: () => new Date(),
  newId: () => crypto.randomUUID(),
});
