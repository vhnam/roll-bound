CREATE TABLE "lab_receipts" (
	"owner_id" text,
	"id" uuid,
	"lab_id" uuid,
	"date" text,
	"order_code" text,
	"total" jsonb NOT NULL,
	"lines" jsonb NOT NULL,
	"roll_ids" uuid[] NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "lab_receipts_pkey" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
ALTER TABLE "lab_receipts" ADD CONSTRAINT "lab_receipts_lab_id_labs_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id");