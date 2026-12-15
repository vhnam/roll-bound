CREATE TABLE "film_rolls" (
	"owner_id" text,
	"id" uuid,
	"short_id" text NOT NULL,
	"film_stock_id" uuid NOT NULL,
	"format" text NOT NULL,
	"status" text DEFAULT 'inStock' NOT NULL,
	"exposure_capacity" integer,
	"notes" text,
	"received_date" text,
	"source" text,
	"purchase_price" jsonb,
	"expiry_year" integer,
	"expiry_month" integer,
	"shooting_iso" integer,
	"process" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "film_rolls_pkey" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "film_rolls_owner_short_id_unique" ON "film_rolls" ("owner_id","short_id");--> statement-breakpoint
ALTER TABLE "film_rolls" ADD CONSTRAINT "film_rolls_film_stock_id_film_stocks_id_fkey" FOREIGN KEY ("film_stock_id") REFERENCES "film_stocks"("id");
--> statement-breakpoint
ALTER TABLE "film_rolls" ADD CONSTRAINT "film_rolls_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;
