ALTER TABLE "film_stocks" DROP CONSTRAINT "film_stocks_formats_check";
--> statement-breakpoint
UPDATE "film_stocks"
SET "formats" = array_replace("formats", '35mm', '135')
WHERE '35mm' = ANY("formats");
--> statement-breakpoint
ALTER TABLE "film_stocks"
ADD CONSTRAINT "film_stocks_formats_check"
CHECK ("formats" <@ array['135', '120', '110', '127', 'sheet']::text[]);
