ALTER TABLE "film_roll_sessions" ADD COLUMN "camera_mount_name" text;--> statement-breakpoint
ALTER TABLE "film_roll_sessions" ADD COLUMN "lens_id" uuid;--> statement-breakpoint
ALTER TABLE "film_roll_sessions" ADD COLUMN "lens_title" text;--> statement-breakpoint
ALTER TABLE "film_roll_sessions" ADD COLUMN "lens_mount_name" text;--> statement-breakpoint
ALTER TABLE "film_roll_sessions" ADD CONSTRAINT "film_roll_sessions_owner_id_lens_id_lenses_owner_id_id_fkey" FOREIGN KEY ("owner_id","lens_id") REFERENCES "lenses"("owner_id","id") ON DELETE CASCADE;