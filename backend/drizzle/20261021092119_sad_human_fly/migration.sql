CREATE TYPE "drop_studio"."collection_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "drop_studio"."collections" (
	"id" varchar(256) PRIMARY KEY,
	"brief" text NOT NULL,
	"title" text NOT NULL,
	"status" "drop_studio"."collection_status" DEFAULT 'draft'::"drop_studio"."collection_status" NOT NULL,
	"products" jsonb NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone
);
