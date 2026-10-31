CREATE TABLE "drop_studio"."accounts" (
	"id" varchar(256) PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drop_studio"."sessions" (
	"id" varchar(256) PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drop_studio"."users" (
	"id" varchar(256) PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean NOT NULL,
	"image" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drop_studio"."verifications" (
	"id" varchar(256) PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp,
	"updated_at" timestamp
);
--> statement-breakpoint
-- Hand-added: collections made before sign-in existed have no owner, and nobody
-- may see them now. Drop them so the owner column can be NOT NULL. Their
-- published products stay in the shop (they live in "products").
DELETE FROM "drop_studio"."collections";--> statement-breakpoint
ALTER TABLE "drop_studio"."collections" ADD COLUMN "owner_id" varchar(256) NOT NULL;--> statement-breakpoint
CREATE INDEX "collections_owner_created_idx" ON "drop_studio"."collections" ("owner_id","created_at");--> statement-breakpoint
ALTER TABLE "drop_studio"."accounts" ADD CONSTRAINT "accounts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "drop_studio"."users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "drop_studio"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "drop_studio"."users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "drop_studio"."collections" ADD CONSTRAINT "collections_owner_id_users_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "drop_studio"."users"("id") ON DELETE CASCADE;