CREATE TABLE "RoomGuest" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoomGuest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RoomGuest_tokenHash_key" ON "RoomGuest"("tokenHash");
CREATE UNIQUE INDEX "RoomGuest_roomId_email_key" ON "RoomGuest"("roomId", "email");
CREATE INDEX "RoomGuest_roomId_idx" ON "RoomGuest"("roomId");

ALTER TABLE "RoomGuest" ADD CONSTRAINT "RoomGuest_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
