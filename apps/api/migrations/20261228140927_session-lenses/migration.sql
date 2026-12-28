ALTER TABLE "film_roll_sessions" ADD COLUMN "lenses" jsonb DEFAULT '[]' NOT NULL;--> statement-breakpoint
-- Every record with a lens keeps it as the first of its list. The old columns stay.
UPDATE "film_roll_sessions"
SET "lenses" = jsonb_build_array(jsonb_build_object('id', "lens_id", 'title', "lens_title", 'mountName', "lens_mount_name"))
WHERE "lens_id" IS NOT NULL;
