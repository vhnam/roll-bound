ALTER TABLE "film_stocks"
ADD CONSTRAINT "film_stocks_one_format_family_check"
CHECK (cardinality("formats") = 0 OR cardinality("motion_picture_formats") = 0)
NOT VALID;
