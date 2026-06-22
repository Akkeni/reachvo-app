const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function run() {
  console.log('[Seed] Syncing LinkedIn Seeder accounts from .env...');
  const envIdsStr = process.env.UNIPILE_ACCOUNT_IDS;
  
  if (!envIdsStr) {
    console.error('❌ Error: UNIPILE_ACCOUNT_IDS is not configured in .env');
    process.exit(1);
  }

  const accountIds = envIdsStr
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (accountIds.length === 0) {
    console.log('No accounts to seed.');
    return;
  }

  console.log(`  Found account ids: ${accountIds.join(', ')}`);
  
  try {
    for (const unipileAccountId of accountIds) {
      await prisma.linkedInSeederAccount.upsert({
        where: { unipileAccountId },
        update: {},
        create: {
          unipileAccountId,
          name: `Seeder ${unipileAccountId.slice(-6)}`,
          isActive: true,
        },
      });
    }
    
    const accounts = await prisma.linkedInSeederAccount.findMany();
    console.log('\n✅ Successfully Seeded Accounts:');
    console.log(JSON.stringify(accounts, null, 2));
  } catch (error) {
    console.error('❌ Sync failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

run();
