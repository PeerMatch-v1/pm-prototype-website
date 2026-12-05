ALTER TABLE "shortlisted_reviewer" ADD COLUMN "article_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "shortlisted_reviewer" ADD COLUMN "position" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "submission" ADD COLUMN "embedding" vector(1536) NOT NULL;--> statement-breakpoint
ALTER TABLE "submission" ADD COLUMN "embedding_model" text NOT NULL;--> statement-breakpoint
ALTER TABLE "submission" ADD COLUMN "article_count" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "submission" ADD COLUMN "reviewers_per_article" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "shortlisted_reviewer" ADD CONSTRAINT "shortlisted_reviewer_article_id_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."article"("id") ON DELETE cascade ON UPDATE no action;