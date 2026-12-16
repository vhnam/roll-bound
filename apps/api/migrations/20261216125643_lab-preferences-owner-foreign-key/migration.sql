-- Custom SQL migration file, put your code below! --
-- Better Auth owns "user", so Drizzle's schema can't declare this reference.
ALTER TABLE "lab_preferences" ADD CONSTRAINT "lab_preferences_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;
