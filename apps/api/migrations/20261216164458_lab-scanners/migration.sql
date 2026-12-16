CREATE TABLE "lab_scanners" (
	"lab_id" uuid,
	"scanner_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "lab_scanners_pkey" PRIMARY KEY("lab_id","scanner_id")
);
--> statement-breakpoint
ALTER TABLE "labs" ADD COLUMN "default_scanner_id" uuid;--> statement-breakpoint
CREATE INDEX "lab_scanners_scanner_index" ON "lab_scanners" ("scanner_id");--> statement-breakpoint
ALTER TABLE "lab_scanners" ADD CONSTRAINT "lab_scanners_lab_id_labs_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "lab_scanners" ADD CONSTRAINT "lab_scanners_scanner_id_scanners_id_fkey" FOREIGN KEY ("scanner_id") REFERENCES "scanners"("id");--> statement-breakpoint
ALTER TABLE "labs" ADD CONSTRAINT "labs_default_scanner_pair_fkey" FOREIGN KEY ("id", "default_scanner_id") REFERENCES "lab_scanners" ("lab_id", "scanner_id") DEFERRABLE INITIALLY DEFERRED;
