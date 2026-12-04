ALTER TABLE "chat_message" ADD COLUMN "model" text;--> statement-breakpoint
-- The articles stored before this column existed were embedded with this model.
ALTER TABLE "article" ADD COLUMN "embedding_model" text DEFAULT 'openai/text-embedding-3-small' NOT NULL;--> statement-breakpoint
ALTER TABLE "article" ALTER COLUMN "embedding_model" DROP DEFAULT;
