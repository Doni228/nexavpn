const { YooCheckout } = require('yookassa');
const { PrismaClient } = require('@prisma/client');
const remnawave = require('./remnawave');

const prisma = new PrismaClient();

const yookassa = new YooCheckout({
  shopId: process.env.YOOKASSA_SHOP_ID,
  secretKey: process.env.YOOKASSA_SECRET_KEY,
});

// Цены на тарифы в рублях
const PLAN_PRICES = {
  MONTHLY: { amount: '299.00', label: 'Месячный' },
  QUARTERLY: { amount: '749.00', label: 'Квартальный' },
  ANNUAL: { amount: '2490.00', label: 'Годовой' },
};

/**
 * Создать платёж в ЮKassa
 */
const createPayment = async (userId, plan, promoDiscount = 0) => {
  const planData = PLAN_PRICES[plan];
  if (!planData) throw new Error('Неверный тариф');

  let amount = parseFloat(planData.amount);
  if (promoDiscount > 0) {
    amount = amount * (1 - promoDiscount / 100);
    amount = Math.round(amount * 100) / 100;
  }

  const idempotenceKey = `${userId}-${plan}-${Date.now()}`;

  const payment = await yookassa.createPayment(
    {
      amount: {
        value: amount.toFixed(2),
        currency: 'RUB',
      },
      payment_method_data: { type: 'bank_card' },
      confirmation: {
        type: 'redirect',
        return_url: process.env.YOOKASSA_RETURN_URL,
      },
      description: `NexaVPN — ${planData.label} тариф`,
      metadata: {
        userId,
        plan,
        promoDiscount: promoDiscount.toString(),
      },
      capture: true,
    },
    idempotenceKey
  );

  // Сохраняем платёж в БД
  await prisma.payment.create({
    data: {
      userId,
      yookassaId: payment.id,
      amount,
      status: 'PENDING',
      plan,
      metadata: { idempotenceKey },
    },
  });

  return {
    paymentId: payment.id,
    confirmationUrl: payment.confirmation.confirmation_url,
  };
};

/**
 * Обработка webhook от ЮKassa
 */
const handleWebhook = async (body) => {
  const event = typeof body === 'string' ? JSON.parse(body) : body;

  if (event.event !== 'payment.succeeded') {
    return { handled: false, reason: `Событие ${event.event} пропущено` };
  }

  const payment = event.object;
  const { userId, plan } = payment.metadata;

  // Проверяем что платёж ещё не обработан
  const existingPayment = await prisma.payment.findUnique({
    where: { yookassaId: payment.id },
  });

  if (!existingPayment || existingPayment.status === 'SUCCEEDED') {
    return { handled: false, reason: 'Платёж уже обработан или не найден' };
  }

  // Транзакция — обновляем всё атомарно
  await prisma.$transaction(async (tx) => {
    // 1. Обновляем статус платежа
    await tx.payment.update({
      where: { yookassaId: payment.id },
      data: { status: 'SUCCEEDED' },
    });

    // 2. Получаем пользователя
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error(`Пользователь ${userId} не найден`);

    // 3. Проверяем есть ли уже VPN конфиг
    const existingConfig = await tx.vpnConfig.findUnique({
      where: { userId },
    });

    let vpnData;
    const username = user.email.split('@')[0] + '_' + userId.slice(0, 6);

    if (existingConfig?.remnaUuid) {
      // Продлеваем существующего пользователя
      vpnData = await remnawave.extendUser(username, plan);
    } else {
      // Создаём нового пользователя в Remnawave
      vpnData = await remnawave.createUser({ email: user.email, plan });
    }

    const subscribeUrl = remnawave.getSubscribeUrl(
      vpnData.username || username
    );

    // 4. Сохраняем VPN конфиг
    await tx.vpnConfig.upsert({
      where: { userId },
      create: {
        userId,
        remnaUuid: vpnData.uuid || vpnData.id,
        configData: JSON.stringify(vpnData),
        subscribeUrl,
        server: vpnData.inbounds
          ? Object.keys(vpnData.inbounds)[0]
          : 'default',
      },
      update: {
        remnaUuid: vpnData.uuid || vpnData.id,
        configData: JSON.stringify(vpnData),
        subscribeUrl,
      },
    });

    // 5. Обновляем подписку
    const expireDate = new Date();
    const daysMap = { MONTHLY: 30, QUARTERLY: 90, ANNUAL: 365 };
    expireDate.setDate(expireDate.getDate() + (daysMap[plan] || 30));

    await tx.subscription.upsert({
      where: { userId },
      create: {
        userId,
        plan,
        status: 'ACTIVE',
        expiresAt: expireDate,
      },
      update: {
        plan,
        status: 'ACTIVE',
        expiresAt: expireDate,
      },
    });
  });

  return { handled: true };
};

module.exports = { createPayment, handleWebhook, PLAN_PRICES };
