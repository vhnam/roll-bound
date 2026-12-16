CREATE TABLE "lab_preferences" (
	"owner_id" text,
	"lab_id" uuid,
	"favorite" boolean DEFAULT false NOT NULL,
	"notes" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "lab_preferences_pkey" PRIMARY KEY("owner_id","lab_id"),
	CONSTRAINT "lab_preferences_notes_check" CHECK ("notes" is null or char_length("notes") <= 2000),
	CONSTRAINT "lab_preferences_version_check" CHECK ("version" >= 1)
);
--> statement-breakpoint
CREATE INDEX "lab_preferences_lab_index" ON "lab_preferences" ("lab_id");--> statement-breakpoint
ALTER TABLE "lab_preferences" ADD CONSTRAINT "lab_preferences_lab_id_labs_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE;