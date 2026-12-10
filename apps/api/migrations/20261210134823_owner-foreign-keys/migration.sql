-- Better Auth owns "user", so Drizzle's schema can't reference it. Deleting an account
-- deletes its gear and its ID reservations.
ALTER TABLE "cameras" ADD CONSTRAINT "cameras_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "lenses" ADD CONSTRAINT "lenses_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "gear_id_reservations" ADD CONSTRAINT "gear_id_reservations_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;
