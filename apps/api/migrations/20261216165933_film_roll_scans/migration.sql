CREATE TABLE "film_roll_scans" (
	"owner_id" text,
	"id" uuid,
	"roll_id" uuid NOT NULL,
	"method" text NOT NULL,
	"lab_id" uuid,
	"self_scanned" boolean DEFAULT false NOT NULL,
	"scanner_id" uuid,
	"scan_date" text,
	"cost" jsonb,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "film_roll_scans_pkey" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
ALTER TABLE "film_roll_scans" ADD CONSTRAINT "film_roll_scans_lab_id_labs_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id");--> statement-breakpoint
ALTER TABLE "film_roll_scans" ADD CONSTRAINT "film_roll_scans_scanner_id_scanners_id_fkey" FOREIGN KEY ("scanner_id") REFERENCES "scanners"("id");--> statement-breakpoint
ALTER TABLE "film_roll_scans" ADD CONSTRAINT "film_roll_scans_owner_id_roll_id_film_rolls_owner_id_id_fkey" FOREIGN KEY ("owner_id","roll_id") REFERENCES "film_rolls"("owner_id","id") ON DELETE CASCADE;