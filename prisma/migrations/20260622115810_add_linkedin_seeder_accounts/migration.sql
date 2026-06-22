-- CreateTable
CREATE TABLE "LinkedInSeederAccount" (
    "id" TEXT NOT NULL,
    "unipileAccountId" TEXT NOT NULL,
    "name" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LinkedInSeederAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LinkedInSeederAccount_unipileAccountId_key" ON "LinkedInSeederAccount"("unipileAccountId");
