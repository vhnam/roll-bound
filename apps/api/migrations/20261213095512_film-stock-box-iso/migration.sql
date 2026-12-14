ALTER TABLE "film_stocks" RENAME COLUMN "iso_range_min" TO "box_iso_min";--> statement-breakpoint
ALTER TABLE "film_stocks" RENAME COLUMN "iso_range_max" TO "box_iso_max";--> statement-breakpoint
ALTER TABLE "film_stocks" DROP CONSTRAINT "film_stocks_nominal_iso_check";--> statement-breakpoint
ALTER TABLE "film_stocks" DROP CONSTRAINT "film_stocks_iso_contains_nominal_check";--> statement-breakpoint
ALTER TABLE "film_stocks" RENAME CONSTRAINT "film_stocks_iso_range_check" TO "film_stocks_box_iso_check";--> statement-breakpoint
UPDATE "film_stocks" SET "box_iso_min" = "nominal_iso", "box_iso_max" = "nominal_iso" WHERE "box_iso_min" IS NULL AND "nominal_iso" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "film_stocks" DROP COLUMN "nominal_iso";--> statement-breakpoint
ALTER TABLE "film_stocks" DROP CONSTRAINT "film_stocks_box_iso_check", ADD CONSTRAINT "film_stocks_box_iso_check" CHECK (("box_iso_min" is null and "box_iso_max" is null) or ("box_iso_min" is not null and "box_iso_max" is not null and "box_iso_min" between 1 and 25600 and "box_iso_max" between "box_iso_min" and 25600));
