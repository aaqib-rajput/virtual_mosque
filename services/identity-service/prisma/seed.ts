import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding identity-service...');

  const adminPasswordHash = await bcrypt.hash('LocalAdmin123!', 10);
  const memberPasswordHash = await bcrypt.hash('LocalMember123!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@mosqueconnect.local' },
    update: {
      password: adminPasswordHash,
      name: 'Local Admin',
      role: 'SUPER_ADMIN',
    },
    create: {
      id: 'local-admin',
      email: 'admin@mosqueconnect.local',
      password: adminPasswordHash,
      name: 'Local Admin',
      role: 'SUPER_ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'member@mosqueconnect.local' },
    update: {
      password: memberPasswordHash,
      name: 'Local Member',
      role: 'MEMBER',
    },
    create: {
      id: 'local-member',
      email: 'member@mosqueconnect.local',
      password: memberPasswordHash,
      name: 'Local Member',
      role: 'MEMBER',
    },
  });

  console.log('Seed completed for identity-service.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
