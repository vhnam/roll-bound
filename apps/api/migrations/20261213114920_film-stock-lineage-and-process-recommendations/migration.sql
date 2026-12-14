ALTER TABLE "film_stocks" DROP CONSTRAINT "film_stocks_process_check";--> statement-breakpoint
ALTER TABLE "film_stocks" ADD COLUMN "original_stock_id" uuid;--> statement-breakpoint
ALTER TABLE "film_stocks" ADD COLUMN "box_iso_label" text;--> statement-breakpoint
ALTER TABLE "film_stocks" ADD COLUMN "process_recommendations" jsonb DEFAULT '[]' NOT NULL;--> statement-breakpoint
UPDATE "film_stocks" SET "process_recommendations" = jsonb_build_array(jsonb_build_object('process', "process", 'recommendedShootingIso', null)) WHERE "process" IS NOT NULL;--> statement-breakpoint
UPDATE "film_stocks" SET "box_iso_label" = CASE WHEN "box_iso_min" = "box_iso_max" THEN "box_iso_min"::text ELSE "box_iso_min"::text || '-' || "box_iso_max"::text END WHERE "box_iso_min" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "film_stocks" DROP COLUMN "process";--> statement-breakpoint
ALTER TABLE "film_stocks" ADD CONSTRAINT "film_stocks_original_stock_id_film_stocks_id_fkey" FOREIGN KEY ("original_stock_id") REFERENCES "film_stocks"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "film_stocks" ADD CONSTRAINT "film_stocks_process_recommendations_check" CHECK (jsonb_typeof("process_recommendations") = 'array');
