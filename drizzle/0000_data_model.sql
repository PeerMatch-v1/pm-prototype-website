CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "chat_message" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "chat_message_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"submission_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "article" (
	"id" text PRIMARY KEY NOT NULL,
	"doi" text,
	"title" text NOT NULL,
	"abstract" text,
	"type" text NOT NULL,
	"publication_year" integer NOT NULL,
	"cited_by_count" integer NOT NULL,
	"fwci" double precision,
	"citation_percentile" double precision,
	"is_top_10_percent" boolean,
	"is_top_1_percent" boolean,
	"embedding" vector(1536) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "article_keyword" (
	"article_id" text NOT NULL,
	"keyword_id" text NOT NULL,
	CONSTRAINT "article_keyword_article_id_keyword_id_pk" PRIMARY KEY("article_id","keyword_id")
);
--> statement-breakpoint
CREATE TABLE "article_topic" (
	"article_id" text NOT NULL,
	"topic_id" text NOT NULL,
	"score" double precision NOT NULL,
	"is_primary" boolean NOT NULL,
	CONSTRAINT "article_topic_article_id_topic_id_pk" PRIMARY KEY("article_id","topic_id")
);
--> statement-breakpoint
CREATE TABLE "author" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"orcid" text,
	"publication_count" integer
);
--> statement-breakpoint
CREATE TABLE "authorship" (
	"article_id" text NOT NULL,
	"author_id" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "authorship_article_id_author_id_pk" PRIMARY KEY("article_id","author_id")
);
--> statement-breakpoint
CREATE TABLE "authorship_institution" (
	"article_id" text NOT NULL,
	"author_id" text NOT NULL,
	"institution_id" text NOT NULL,
	CONSTRAINT "authorship_institution_article_id_author_id_institution_id_pk" PRIMARY KEY("article_id","author_id","institution_id")
);
--> statement-breakpoint
CREATE TABLE "education" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "education_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"author_id" text NOT NULL,
	"organization" text NOT NULL,
	"role_title" text,
	"start_year" integer,
	"end_year" integer,
	CONSTRAINT "education_entry_unique" UNIQUE NULLS NOT DISTINCT("author_id","organization","role_title","start_year","end_year")
);
--> statement-breakpoint
CREATE TABLE "institution" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"ror" text,
	"type" text,
	"country_code" text,
	"region" text,
	"city" text,
	"latitude" double precision,
	"longitude" double precision
);
--> statement-breakpoint
CREATE TABLE "keyword" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topic" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"subfield" text NOT NULL,
	"field" text NOT NULL,
	"domain" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "excluded_reviewer" (
	"submission_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	CONSTRAINT "excluded_reviewer_submission_id_author_id_pk" PRIMARY KEY("submission_id","author_id")
);
--> statement-breakpoint
CREATE TABLE "shortlisted_reviewer" (
	"submission_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"match" double precision NOT NULL,
	CONSTRAINT "shortlisted_reviewer_submission_id_author_id_pk" PRIMARY KEY("submission_id","author_id")
);
--> statement-breakpoint
CREATE TABLE "submission" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"abstract" text NOT NULL,
	"keywords" text[] NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "submission_author" (
	"submission_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"author_id" text,
	CONSTRAINT "submission_author_submission_id_position_pk" PRIMARY KEY("submission_id","position")
);
--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_submission_id_submission_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submission"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_keyword" ADD CONSTRAINT "article_keyword_article_id_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."article"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_keyword" ADD CONSTRAINT "article_keyword_keyword_id_keyword_id_fk" FOREIGN KEY ("keyword_id") REFERENCES "public"."keyword"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_topic" ADD CONSTRAINT "article_topic_article_id_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."article"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_topic" ADD CONSTRAINT "article_topic_topic_id_topic_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authorship" ADD CONSTRAINT "authorship_article_id_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."article"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authorship" ADD CONSTRAINT "authorship_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authorship_institution" ADD CONSTRAINT "authorship_institution_institution_id_institution_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institution"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authorship_institution" ADD CONSTRAINT "authorship_institution_authorship_fk" FOREIGN KEY ("article_id","author_id") REFERENCES "public"."authorship"("article_id","author_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "education" ADD CONSTRAINT "education_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "excluded_reviewer" ADD CONSTRAINT "excluded_reviewer_submission_id_submission_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submission"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "excluded_reviewer" ADD CONSTRAINT "excluded_reviewer_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shortlisted_reviewer" ADD CONSTRAINT "shortlisted_reviewer_submission_id_submission_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submission"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shortlisted_reviewer" ADD CONSTRAINT "shortlisted_reviewer_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission" ADD CONSTRAINT "submission_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_author" ADD CONSTRAINT "submission_author_submission_id_submission_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submission"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_author" ADD CONSTRAINT "submission_author_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_message_submissionId_idx" ON "chat_message" USING btree ("submission_id");--> statement-breakpoint
CREATE INDEX "authorship_authorId_idx" ON "authorship" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "submission_userId_idx" ON "submission" USING btree ("user_id");