CREATE TABLE "ReminderDelivery" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReminderDelivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReminderDelivery_kind_targetId_userId_key" ON "ReminderDelivery"("kind", "targetId", "userId");
CREATE INDEX "ReminderDelivery_targetId_idx" ON "ReminderDelivery"("targetId");
