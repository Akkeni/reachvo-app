-- CreateTable
CREATE TABLE "ContactList" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ContactList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactListContact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "contactListId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactListContact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContactList_workspaceId_idx" ON "ContactList"("workspaceId");

-- CreateIndex
CREATE INDEX "ContactList_userId_idx" ON "ContactList"("userId");

-- CreateIndex
CREATE INDEX "ContactListContact_workspaceId_idx" ON "ContactListContact"("workspaceId");

-- CreateIndex
CREATE INDEX "ContactListContact_contactListId_idx" ON "ContactListContact"("contactListId");

-- CreateIndex
CREATE INDEX "ContactListContact_contactId_idx" ON "ContactListContact"("contactId");

-- CreateIndex
CREATE UNIQUE INDEX "ContactListContact_contactListId_contactId_key" ON "ContactListContact"("contactListId", "contactId");

-- AddForeignKey
ALTER TABLE "ContactList" ADD CONSTRAINT "ContactList_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactList" ADD CONSTRAINT "ContactList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactListContact" ADD CONSTRAINT "ContactListContact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactListContact" ADD CONSTRAINT "ContactListContact_contactListId_fkey" FOREIGN KEY ("contactListId") REFERENCES "ContactList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactListContact" ADD CONSTRAINT "ContactListContact_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------------
ALTER TABLE "ContactList" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ContactListContact" ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- WORKSPACE ISOLATION RLS POLICIES
-- ---------------------------------------------------------------------------
CREATE POLICY "workspace_isolation_ContactList" ON "ContactList"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

CREATE POLICY "workspace_isolation_ContactListContact" ON "ContactListContact"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));
