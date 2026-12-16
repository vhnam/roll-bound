CREATE TABLE "scanners" (
	"id" uuid PRIMARY KEY,
	"scope" text NOT NULL,
	"owner_id" text,
	"name" text NOT NULL,
	"description" text,
	"status" text DEFAULT 'active' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "scanners_scope_owner_check" CHECK (("scope" = 'public' and "owner_id" is null) or ("scope" = 'personal' and "owner_id" is not null)),
	CONSTRAINT "scanners_text_limits_check" CHECK (btrim("name") <> '' and char_length("name") <= 200 and ("description" is null or char_length("description") <= 2000)),
	CONSTRAINT "scanners_status_check" CHECK ("status" = any(array['active', 'archived']::text[])),
	CONSTRAINT "scanners_version_check" CHECK ("version" >= 1)
);
--> statement-breakpoint
CREATE INDEX "scanners_scope_status_index" ON "scanners" ("scope","status");--> statement-breakpoint
CREATE INDEX "scanners_owner_status_index" ON "scanners" ("owner_id","status");