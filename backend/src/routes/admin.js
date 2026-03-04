const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const remnawave = require('../services/remnawave');

const prisma = new PrismaClient();

// Все маршруты защищены adminAuth
router.use(adminAuth);

// ── GET /api/admin/stats ──────────────────────────────────
router.get('/stats', async (req, res) => {
  const [
    totalUsers,
    activeSubscriptions,
    totalRevenue,
    recentPayments,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.subscription.count({ where: { status: 'ACTIVE' } }),
    prisma.payment.aggregate({
      where: { status: 'SUCCEEDED' },
      _sum: { amount: true },
    }),
    prisma.payment.findMany({
      where: { status: 'SUCCEEDED' },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  res.json({
    totalUsers,
    activeSubscriptions,
    totalRevenue: totalRevenue._sum.amount || 0,
    recentPayments,
  });
});

// ── GET /api/admin/users ──────────────────────────────────
router.get('/users', async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = search
    ? { email: { contains: search, mode: 'insensitive' } }
    : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        subscription: true,
        _count: { select: { payments: true } },
      },
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({ users: users.map(u => ({ ...u, passwordHash: undefined })), total, page: parseInt(page) });
});

// ── PUT /api/admin/users/:id/subscription ─────────────────
router.put('/users/:id/subscription', async (req, res) => {
  const { status, plan, expiresAt } = req.body;

  const sub = await prisma.subscription.upsert({
    where: { userId: req.params.id },
    create: { userId: req.params.id, status, plan, expiresAt: new Date(expiresAt) },
    update: { status, plan, expiresAt: new Date(expiresAt) },
  });

  res.json({ subscription: sub });
});

// ── DELETE /api/admin/users/:id ───────────────────────────
router.delete('/users/:id', async (req, res) => {
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ message: 'Пользователь удалён' });
});

// ── POST /api/admin/promo ─────────────────────────────────
router.post('/promo', async (req, res) => {
  const { code, discount, maxUses, expiresAt } = req.body;

  const promo = await prisma.promoCode.create({
    data: {
      code: code.toUpperCase(),
      discount: parseInt(discount),
      maxUses: maxUses ? parseInt(maxUses) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });

  res.status(201).json({ promo });
});

// ── GET /api/admin/promo ──────────────────────────────────
router.get('/promo', async (req, res) => {
  const promos = await prisma.promoCode.findMany({
    orderBy: { createdAt: 'desc' },
  });
  res.json({ promos });
});

// ── DELETE /api/admin/promo/:id ───────────────────────────
router.delete('/promo/:id', async (req, res) => {
  await prisma.promoCode.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });
  res.json({ message: 'Промокод деактивирован' });
});

module.exports = router;
