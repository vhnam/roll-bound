-- A mount keeps its ID, its primary name as its name, and its description. Aliases,
-- formats, status and the set order are dropped: the list is ordered by name.
ALTER TABLE "mounts" ADD COLUMN "name" text;--> statement-breakpoint
UPDATE "mounts" SET "name" = "mount_names"."display_name", "updated_at" = now()
  FROM "mount_names"
  WHERE "mount_names"."mount_id" = "mounts"."id"
    AND "mount_names"."is_primary"
    AND "mount_names"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "mounts" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
DROP TABLE "mount_names";--> statement-breakpoint
ALTER TABLE "mounts" DROP CONSTRAINT "mounts_formats_check";--> statement-breakpoint
ALTER TABLE "mounts" DROP CONSTRAINT "mounts_position_check";--> statement-breakpoint
ALTER TABLE "mounts" DROP CONSTRAINT "mounts_status_check";--> statement-breakpoint
ALTER TABLE "mounts" DROP COLUMN "formats";--> statement-breakpoint
ALTER TABLE "mounts" DROP COLUMN "position";--> statement-breakpoint
ALTER TABLE "mounts" DROP COLUMN "status";--> statement-breakpoint
CREATE UNIQUE INDEX "mounts_name_index" ON "mounts" (lower(regexp_replace(btrim("name"), '\s+', ' ', 'g'))) WHERE "deleted_at" is null;
