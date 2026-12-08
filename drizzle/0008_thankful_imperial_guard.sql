ALTER TABLE "login_tokens" ADD COLUMN "code_hash" text;--> statement-breakpoint
ALTER TABLE "login_tokens" ADD COLUMN "attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "login_tokens" ADD COLUMN "ip_hash" text;--> statement-breakpoint
ALTER TABLE "login_tokens" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;