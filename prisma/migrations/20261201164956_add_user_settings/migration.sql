-- CreateTable
CREATE TABLE "UserSettings" (
    "id" TEXT NOT NULL,
    "timeFormat" TEXT NOT NULL DEFAULT '12h',
    "weekStart" TEXT NOT NULL DEFAULT 'mon',
    "currency" TEXT NOT NULL DEFAULT '$',
    "notifications" BOOLEAN NOT NULL DEFAULT false,
    "defaultRemind" TEXT NOT NULL DEFAULT 'none',
    "theme" TEXT NOT NULL DEFAULT 'light',
    "userId" TEXT NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
