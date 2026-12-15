CREATE TABLE "film_roll_sessions" (
	"owner_id" text,
	"id" uuid,
	"roll_id" uuid NOT NULL,
	"camera_id" uuid NOT NULL,
	"camera_title" text NOT NULL,
	"camera_format" text NOT NULL,
	"loaded_date" text,
	"unloaded_date" text,
	"exposed_frames" integer,
	"shooting_notes" text,
	"open" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "film_roll_sessions_pkey" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "film_roll_sessions_roll_unique" ON "film_roll_sessions" ("owner_id","roll_id");--> statement-breakpoint
CREATE UNIQUE INDEX "film_roll_sessions_camera_open_unique" ON "film_roll_sessions" ("owner_id","camera_id") WHERE "open" and "deleted_at" is null;--> statement-breakpoint
ALTER TABLE "film_roll_sessions" ADD CONSTRAINT "film_roll_sessions_owner_id_roll_id_film_rolls_owner_id_id_fkey" FOREIGN KEY ("owner_id","roll_id") REFERENCES "film_rolls"("owner_id","id");--> statement-breakpoint
ALTER TABLE "film_roll_sessions" ADD CONSTRAINT "film_roll_sessions_owner_id_camera_id_cameras_owner_id_id_fkey" FOREIGN KEY ("owner_id","camera_id") REFERENCES "cameras"("owner_id","id");