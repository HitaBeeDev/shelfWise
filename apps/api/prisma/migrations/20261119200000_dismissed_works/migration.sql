-- CHECKLIST 25.2: "Not interested" on personal suggestions, per reader and work.
-- CreateTable
CREATE TABLE "dismissed_works" (
    "user_id" UUID NOT NULL,
    "work_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dismissed_works_pkey" PRIMARY KEY ("user_id","work_id")
);

-- CreateIndex
CREATE INDEX "dismissed_works_work_id_idx" ON "dismissed_works"("work_id");

-- AddForeignKey
ALTER TABLE "dismissed_works" ADD CONSTRAINT "dismissed_works_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dismissed_works" ADD CONSTRAINT "dismissed_works_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE CASCADE ON UPDATE CASCADE;

