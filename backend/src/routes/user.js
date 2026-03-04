const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ── GET /api/user/me ──────────────────────────────────────
router.get('/me', auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        subscription: true,
        vpnConfig: {
          select: {
            subscribeUrl: true,
            server: true,
            createdAt: true,
          },
        },
        _count: { select: { referrals: true } },
      },
    });

    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

    const { passwordHash, ...safeUser } = user;
    res.json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения профиля' });
  }
});

// ── GET /api/user/dashboard ───────────────────────────────
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        subscription: true,
        vpnConfig: true,
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        _count: { select: { referrals: true } },
      },
    });

    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

    const now = new Date();
    const sub = user.subscription;
    const isActive =
      sub?.status === 'ACTIVE' && sub?.expiresAt && sub.expiresAt > now;
    const daysLeft = isActive
      ? Math.ceil((sub.expiresAt - now) / (1000 * 60 * 60 * 24))
      : 0;

    res.json({
      email: user.email,
      referralCode: user.referralCode,
      referralsCount: user._count.referrals,
      subscription: {
        isActive,
        daysLeft,
        plan: sub?.plan,
        status: sub?.status,
        expiresAt: sub?.expiresAt,
      },
      hasVpnConfig: !!user.vpnConfig?.subscribeUrl,
      recentPayments: user.payments,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения данных' });
  }
});

module.exports = router;
