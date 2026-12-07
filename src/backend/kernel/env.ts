import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  NEON_AUTH_BASE_URL: z.url(),
  NEON_AUTH_COOKIE_SECRET: z.string().min(32),
  OPENROUTER_API_KEY: z.string().min(1),
  OPENROUTER_EMBEDDING_MODEL: z.string().min(1),
  OPENROUTER_CHAT_MODEL: z.string().min(1),
  // Where new contact messages are posted. Without it, or when empty, they are only saved.
  DISCORD_CONTACT_WEBHOOK_URL: z.preprocess((value) => value || undefined, z.url().optional()),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Invalid environment variables (see .env.example):\n${z.prettifyError(result.error)}`,
  );
}

export const env = result.data;
