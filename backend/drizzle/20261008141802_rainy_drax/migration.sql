CREATE SCHEMA "drop_studio";
--> statement-breakpoint
CREATE TYPE "drop_studio"."product_category" AS ENUM('ceramics', 'textiles', 'enamelware', 'leather', 'paper');--> statement-breakpoint
CREATE TABLE "drop_studio"."products" (
	"id" varchar(256) PRIMARY KEY,
	"slug" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"description" text NOT NULL,
	"category" "drop_studio"."product_category" NOT NULL,
	"price_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'EUR' NOT NULL,
	"material" text NOT NULL,
	"colorway" text NOT NULL,
	"stock" integer DEFAULT 0 NOT NULL,
	"image_url" text,
	"attributes" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "products_category_idx" ON "drop_studio"."products" ("category");