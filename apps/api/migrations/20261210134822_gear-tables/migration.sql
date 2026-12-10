CREATE TABLE "cameras" (
	"owner_id" text,
	"id" uuid,
	"brand" text NOT NULL,
	"model" text NOT NULL,
	"nickname" text,
	"serial_number" text,
	"ownership" text DEFAULT 'owned' NOT NULL,
	"favourite" boolean DEFAULT false NOT NULL,
	"purchase_date" date,
	"purchase_price_amount" numeric,
	"purchase_price_currency" text,
	"condition" text,
	"notes" text,
	"ever_used_on_roll" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"format" text NOT NULL,
	"lens_type" text NOT NULL,
	"mount_id" uuid,
	"built_in_lens_name" text,
	"built_in_focal_min_mm" double precision,
	"built_in_focal_max_mm" double precision,
	"built_in_max_aperture_wide" double precision,
	"built_in_max_aperture_tele" double precision,
	"built_in_apertures" double precision[],
	"built_in_serial_number" text,
	"shutter_speeds" text[] DEFAULT '{}'::text[] NOT NULL,
	"has_bulb" boolean DEFAULT false NOT NULL,
	"has_time" boolean DEFAULT false NOT NULL,
	CONSTRAINT "cameras_pkey" PRIMARY KEY("owner_id","id"),
	CONSTRAINT "cameras_ownership_check" CHECK ("ownership" in ('owned', 'previouslyOwned')),
	CONSTRAINT "cameras_condition_check" CHECK ("condition" is null or "condition" in ('mint', 'excellent', 'good', 'fair', 'poor')),
	CONSTRAINT "cameras_purchase_price_check" CHECK (("purchase_price_amount" is null and "purchase_price_currency" is null)
        or ("purchase_price_amount" is not null and "purchase_price_currency" is not null
          and "purchase_price_amount" >= 0 and "purchase_price_currency" ~ '^[A-Z]{3}$')),
	CONSTRAINT "cameras_version_check" CHECK ("version" >= 1),
	CONSTRAINT "cameras_format_check" CHECK ("format" in ('35mm', '120', '110', '127', 'sheet', 'perBack', 'other')),
	CONSTRAINT "cameras_lens_type_check" CHECK (("lens_type" = 'fixed'
          and "mount_id" is null
          and "built_in_lens_name" is not null
          and "built_in_focal_min_mm" is not null
          and "built_in_focal_max_mm" is not null
          and "built_in_max_aperture_wide" is not null
          and "built_in_apertures" is not null)
        or ("lens_type" = 'interchangeable'
          and "built_in_lens_name" is null
          and "built_in_focal_min_mm" is null
          and "built_in_focal_max_mm" is null
          and "built_in_max_aperture_wide" is null
          and "built_in_max_aperture_tele" is null
          and "built_in_apertures" is null
          and "built_in_serial_number" is null)),
	CONSTRAINT "cameras_built_in_optics_check" CHECK ("built_in_focal_min_mm" is null or (
      "built_in_focal_min_mm" > 0
      and "built_in_focal_max_mm" >= "built_in_focal_min_mm"
      and "built_in_max_aperture_wide" > 0
      and ("built_in_max_aperture_tele" is null
        or ("built_in_max_aperture_tele" > 0 and "built_in_focal_max_mm" > "built_in_focal_min_mm"))
    ))
);
--> statement-breakpoint
CREATE TABLE "gear_id_reservations" (
	"owner_id" text,
	"collection" text,
	"item_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gear_id_reservations_pkey" PRIMARY KEY("owner_id","collection","item_id"),
	CONSTRAINT "gear_id_reservations_collection_check" CHECK ("collection" in ('cameras', 'lenses'))
);
--> statement-breakpoint
CREATE TABLE "lenses" (
	"owner_id" text,
	"id" uuid,
	"brand" text NOT NULL,
	"model" text NOT NULL,
	"nickname" text,
	"serial_number" text,
	"ownership" text DEFAULT 'owned' NOT NULL,
	"favourite" boolean DEFAULT false NOT NULL,
	"purchase_date" date,
	"purchase_price_amount" numeric,
	"purchase_price_currency" text,
	"condition" text,
	"notes" text,
	"ever_used_on_roll" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"mount_id" uuid,
	"focal_min_mm" double precision NOT NULL,
	"focal_max_mm" double precision NOT NULL,
	"max_aperture_wide" double precision NOT NULL,
	"max_aperture_tele" double precision,
	"apertures" double precision[] DEFAULT '{}'::double precision[] NOT NULL,
	CONSTRAINT "lenses_pkey" PRIMARY KEY("owner_id","id"),
	CONSTRAINT "lenses_ownership_check" CHECK ("ownership" in ('owned', 'previouslyOwned')),
	CONSTRAINT "lenses_condition_check" CHECK ("condition" is null or "condition" in ('mint', 'excellent', 'good', 'fair', 'poor')),
	CONSTRAINT "lenses_purchase_price_check" CHECK (("purchase_price_amount" is null and "purchase_price_currency" is null)
        or ("purchase_price_amount" is not null and "purchase_price_currency" is not null
          and "purchase_price_amount" >= 0 and "purchase_price_currency" ~ '^[A-Z]{3}$')),
	CONSTRAINT "lenses_version_check" CHECK ("version" >= 1),
	CONSTRAINT "lenses_optics_check" CHECK ("focal_min_mm" is null or (
      "focal_min_mm" > 0
      and "focal_max_mm" >= "focal_min_mm"
      and "max_aperture_wide" > 0
      and ("max_aperture_tele" is null
        or ("max_aperture_tele" > 0 and "focal_max_mm" > "focal_min_mm"))
    ))
);
--> statement-breakpoint
CREATE TABLE "mount_names" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"normalized_name" text NOT NULL,
	"display_name" text NOT NULL,
	"mount_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "mount_names_normalized_check" CHECK ("normalized_name" = lower(regexp_replace(btrim("display_name"), '\s+', ' ', 'g')))
);
--> statement-breakpoint
CREATE TABLE "mounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"description" text,
	"formats" text[] NOT NULL,
	"position" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "mounts_formats_check" CHECK (cardinality("formats") > 0
        and "formats" <@ array['35mm', '120', '110', '127', 'sheet']::text[]),
	CONSTRAINT "mounts_position_check" CHECK ("position" >= 0),
	CONSTRAINT "mounts_status_check" CHECK ("status" in ('active', 'retired')),
	CONSTRAINT "mounts_version_check" CHECK ("version" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "mount_names_normalized_name_index" ON "mount_names" ("normalized_name") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "mount_names_one_primary_index" ON "mount_names" ("mount_id") WHERE "is_primary" and "deleted_at" is null;--> statement-breakpoint
ALTER TABLE "cameras" ADD CONSTRAINT "cameras_mount_id_mounts_id_fkey" FOREIGN KEY ("mount_id") REFERENCES "mounts"("id");--> statement-breakpoint
ALTER TABLE "lenses" ADD CONSTRAINT "lenses_mount_id_mounts_id_fkey" FOREIGN KEY ("mount_id") REFERENCES "mounts"("id");--> statement-breakpoint
ALTER TABLE "mount_names" ADD CONSTRAINT "mount_names_mount_id_mounts_id_fkey" FOREIGN KEY ("mount_id") REFERENCES "mounts"("id");