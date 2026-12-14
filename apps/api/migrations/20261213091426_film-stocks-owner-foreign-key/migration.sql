-- Custom SQL migration file, put your code below! --
-- Better Auth owns "user", so Drizzle's schema can't declare this reference.
ALTER TABLE "film_stocks" ADD CONSTRAINT "film_stocks_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;
