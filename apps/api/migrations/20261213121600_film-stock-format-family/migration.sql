ALTER TABLE "film_stocks"
ADD COLUMN "format_family" text NOT NULL DEFAULT 'still';
--> statement-breakpoint
UPDATE "film_stocks"
SET "format_family" = 'motionPicture'
WHERE cardinality("motion_picture_formats") > 0
  AND cardinality("formats") = 0;
--> statement-breakpoint
ALTER TABLE "film_stocks"
DROP CONSTRAINT "film_stocks_one_format_family_check";
--> statement-breakpoint
ALTER TABLE "film_stocks"
ADD CONSTRAINT "film_stocks_format_family_check"
CHECK (
  "format_family" IN ('still', 'motionPicture')
  AND (
    ("format_family" = 'still' AND cardinality("motion_picture_formats") = 0)
    OR ("format_family" = 'motionPicture' AND cardinality("formats") = 0)
  )
)
NOT VALID;
