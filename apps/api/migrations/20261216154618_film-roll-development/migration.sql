ALTER TABLE "film_rolls" ADD COLUMN "development_lab_id" uuid;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "self_developed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "submission_date" text;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "push_pull" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "negative_code" text;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "processing_notes" text;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "developed_date" text;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD COLUMN "processing_cost" jsonb;--> statement-breakpoint
ALTER TABLE "film_rolls" ADD CONSTRAINT "film_rolls_development_lab_id_labs_id_fkey" FOREIGN KEY ("development_lab_id") REFERENCES "labs"("id");