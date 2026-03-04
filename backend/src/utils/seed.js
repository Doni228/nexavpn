require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@nexavpn.com';
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { role: 'ADMIN' },
    });
    console.log(`✅ Админ ${email} уже существует, роль обновлена`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'ADMIN',
      isVerified: true,
      subscription: { create: { status: 'ACTIVE', plan: 'ANNUAL' } },
    },
  });

  console.log(`✅ Создан admin: ${email} / ${password}`);
  console.log('⚠️  Смените пароль после первого входа!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
