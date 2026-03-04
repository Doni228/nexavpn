const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { createPayment, handleWebhook, PLAN_PRICES } = require('../services/payments');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ── GET /api/payments/plans ───────────────────────────────
router.get('/plans', (req, res) => {
  res.json({
    plans: [
      {
        id: 'MONTHLY',
        name: 'Месячный',
        price: PLAN_PRICES.MONTHLY.amount,
        period: '1 месяц',
        features: ['Безлимитный трафик', 'Все серверы', 'Поддержка 24/7'],
        popular: false,
      },
      {
        id: 'QUARTERLY',
        name: 'Квартальный',
        price: PLAN_PRICES.QUARTERLY.amount,
        period: '3 месяца',
        features: ['Безлимитный трафик', 'Все серверы', 'Поддержка 24/7', 'Скидка 17%'],
        popular: true,
      },
      {
        id: 'ANNUAL',
        name: 'Годовой',
        price: PLAN_PRICES.ANNUAL.amount,
        period: '12 месяцев',
        features: ['Безлимитный трафик', 'Все серверы', 'Поддержка 24/7', 'Скидка 31%'],
        popular: false,
      },
    ],
  });
});

// ── POST /api/payments/create ─────────────────────────────
router.post('/create', auth, async (req, res) => {
  const { plan, promoCode } = req.body;

  if (!['MONTHLY', 'QUARTERLY', 'ANNUAL'].includes(plan)) {
    return res.status(400).json({ error: 'Неверный тариф' });
  }

  let promoDiscount = 0;

  // Проверяем промокод если передан
  if (promoCode) {
    const promo = await prisma.promoCode.findUnique({
      where: { code: promoCode.toUpperCase() },
      include: { usages: { where: { userId: req.userId } } },
    });

    if (!promo || !promo.isActive) {
      return res.status(400).json({ error: 'Промокод недействителен' });
    }
    if (promo.expiresAt && promo.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Промокод истёк' });
    }
    if (promo.maxUses && promo.usedCount >= promo.maxUses) {
      return res.status(400).json({ error: 'Промокод исчерпан' });
    }
    if (promo.usages.length > 0) {
      return res.status(400).json({ error: 'Вы уже использовали этот промокод' });
    }

    promoDiscount = promo.discount;

    // Фиксируем использование промокода
    await prisma.$transaction([
      prisma.promoUsage.create({
        data: { userId: req.userId, promoCodeId: promo.id },
      }),
      prisma.promoCode.update({
        where: { id: promo.id },
        data: { usedCount: { increment: 1 } },
      }),
    ]);
  }

  try {
    const result = await createPayment(req.userId, plan, promoDiscount);
    res.json(result);
  } catch (err) {
    console.error('Payment create error:', err);
    res.status(500).json({ error: 'Ошибка при создании платежа' });
  }
});

// ── POST /api/payments/webhook ────────────────────────────
// Должен принимать raw body (настроено в index.js)
router.post('/webhook', async (req, res) => {
  try {
    const body = req.body.toString();

    // TODO: Верифицировать IP адрес ЮKassa (185.71.76.0/27, 185.71.77.0/27)
    // В продакшене проверяйте IP через middleware

    const result = await handleWebhook(body);
    console.log('[Webhook]', result);
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(200).json({ ok: true }); // Всегда 200 для ЮKassa
  }
});

// ── GET /api/payments/history ─────────────────────────────
router.get('/history', auth, async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json({ payments });
});

module.exports = router;
