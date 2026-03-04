const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const auth = require('../middleware/auth');
const remnawave = require('../services/remnawave');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ── GET /api/vpn/config ───────────────────────────────────
router.get('/config', auth, async (req, res) => {
  try {
    const config = await prisma.vpnConfig.findUnique({
      where: { userId: req.userId },
    });

    if (!config) {
      return res.status(404).json({ error: 'VPN конфигурация не найдена. Оформите подписку.' });
    }

    // Получаем актуальную статистику из Remnawave
    let stats = null;
    if (config.remnaUuid) {
      try {
        const configData = config.configData ? JSON.parse(config.configData) : {};
        const username = configData.username;
        if (username) {
          stats = await remnawave.getUserStats(username);
        }
      } catch (e) {
        console.warn('Не удалось получить статистику из Remnawave:', e.message);
      }
    }

    res.json({
      subscribeUrl: config.subscribeUrl,
      server: config.server,
      stats,
    });
  } catch (err) {
    console.error('VPN config error:', err);
    res.status(500).json({ error: 'Ошибка получения конфигурации' });
  }
});

// ── GET /api/vpn/qr ───────────────────────────────────────
router.get('/qr', auth, async (req, res) => {
  try {
    const config = await prisma.vpnConfig.findUnique({
      where: { userId: req.userId },
    });

    if (!config?.subscribeUrl) {
      return res.status(404).json({ error: 'Подписка не найдена' });
    }

    const qrDataUrl = await QRCode.toDataURL(config.subscribeUrl, {
      width: 256,
      margin: 2,
      color: { dark: '#5b6ef5', light: '#060810' },
    });

    res.json({ qr: qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка генерации QR кода' });
  }
});

// ── GET /api/vpn/servers ──────────────────────────────────
router.get('/servers', auth, async (req, res) => {
  try {
    const nodes = await remnawave.getNodes();
    res.json({ servers: nodes });
  } catch (err) {
    console.error('Nodes error:', err);
    // Возвращаем заглушку если Remnawave недоступен
    res.json({
      servers: [
        { id: 1, name: 'EU-1 (Нидерланды)', flag: '🇳🇱', status: 'active' },
        { id: 2, name: 'EU-2 (Германия)', flag: '🇩🇪', status: 'active' },
        { id: 3, name: 'US-1 (Нью-Йорк)', flag: '🇺🇸', status: 'active' },
      ],
    });
  }
});

// ── GET /api/vpn/status ───────────────────────────────────
router.get('/status', auth, async (req, res) => {
  try {
    const [subscription, config] = await Promise.all([
      prisma.subscription.findUnique({ where: { userId: req.userId } }),
      prisma.vpnConfig.findUnique({ where: { userId: req.userId } }),
    ]);

    const now = new Date();
    const isActive =
      subscription?.status === 'ACTIVE' &&
      subscription?.expiresAt &&
      subscription.expiresAt > now;

    const daysLeft = isActive
      ? Math.ceil((subscription.expiresAt - now) / (1000 * 60 * 60 * 24))
      : 0;

    res.json({
      isActive,
      daysLeft,
      expiresAt: subscription?.expiresAt,
      plan: subscription?.plan,
      hasConfig: !!config?.subscribeUrl,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения статуса' });
  }
});

module.exports = router;
