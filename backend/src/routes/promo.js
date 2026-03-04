const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ── POST /api/promo/validate ──────────────────────────────
router.post('/validate', auth, async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Код не передан' });

  const promo = await prisma.promoCode.findUnique({
    where: { code: code.toUpperCase() },
    include: { usages: { where: { userId: req.userId } } },
  });

  if (!promo || !promo.isActive) {
    return res.status(400).json({ valid: false, error: 'Промокод не найден' });
  }
  if (promo.expiresAt && promo.expiresAt < new Date()) {
    return res.status(400).json({ valid: false, error: 'Промокод истёк' });
  }
  if (promo.maxUses && promo.usedCount >= promo.maxUses) {
    return res.status(400).json({ valid: false, error: 'Промокод исчерпан' });
  }
  if (promo.usages.length > 0) {
    return res.status(400).json({ valid: false, error: 'Вы уже использовали этот промокод' });
  }

  res.json({ valid: true, discount: promo.discount });
});

module.exports = router;
