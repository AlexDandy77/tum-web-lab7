CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "Category" AS ENUM ('health', 'fitness', 'learning', 'mindfulness', 'productivity', 'social', 'other');
CREATE TYPE "Frequency" AS ENUM ('daily', 'weekly');

CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'USER',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "habits" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "description" VARCHAR(500) NOT NULL DEFAULT '',
  "category" "Category" NOT NULL,
  "frequency" "Frequency" NOT NULL,
  "created_at" DATE NOT NULL DEFAULT CURRENT_DATE,
  "liked" BOOLEAN NOT NULL DEFAULT false,
  "archived_at" DATE,
  "sort_order" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "habits_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "completions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "habit_id" UUID NOT NULL,
  "completed_at" DATE NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "completions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "habits_user_id_archived_at_sort_order_idx" ON "habits"("user_id", "archived_at", "sort_order");
CREATE INDEX "habits_user_id_sort_order_idx" ON "habits"("user_id", "sort_order");
CREATE UNIQUE INDEX "completions_habit_id_completed_at_key" ON "completions"("habit_id", "completed_at");
CREATE INDEX "completions_habit_id_completed_at_idx" ON "completions"("habit_id", "completed_at");

ALTER TABLE "habits"
  ADD CONSTRAINT "habits_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "completions"
  ADD CONSTRAINT "completions_habit_id_fkey"
  FOREIGN KEY ("habit_id") REFERENCES "habits"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
