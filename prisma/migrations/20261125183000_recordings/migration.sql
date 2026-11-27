-- Replace the empty recording shell with the Cloudinary playback row.
DROP TABLE "Recording";

CREATE TYPE "RecordingStatus" AS ENUM ('RECORDING', 'FINISHING', 'READY', 'FAILED');

CREATE TABLE "Recording" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "egressId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "cloudinaryId" TEXT,
    "status" "RecordingStatus" NOT NULL DEFAULT 'RECORDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recording_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Recording_roomId_key" ON "Recording"("roomId");
CREATE INDEX "Recording_userId_idx" ON "Recording"("userId");
CREATE INDEX "Recording_status_idx" ON "Recording"("status");

ALTER TABLE "Recording" ADD CONSTRAINT "Recording_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Recording" ADD CONSTRAINT "Recording_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
