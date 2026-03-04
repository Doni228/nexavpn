# 🔐 NexaVPN — Fullstack VPN Sales Platform

Полнофункциональный сайт продажи VPN-доступа с интеграцией Remnawave.

## 🏗 Стек

| Слой | Технология |
|------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express, Prisma ORM |
| База данных | PostgreSQL 16 |
| Авторизация | JWT (access + refresh tokens) |
| Платежи | ЮKassa |
| VPN интеграция | Remnawave API |
| Деплой | Docker + Nginx + SSL |

## 📁 Структура проекта

```
nexavpn/
├── frontend/               # Next.js 14
│   ├── app/
│   │   ├── page.tsx        # Главная (лендинг)
│   │   ├── auth/
│   │   │   ├── login/      # Страница входа
│   │   │   └── register/   # Страница регистрации
│   │   ├── dashboard/      # Личный кабинет
│   │   └── admin/          # Админ-панель
│   └── lib/
│       ├── api.ts          # Axios клиент + auth interceptors
│       └── store.ts        # Zustand store (состояние авторизации)
├── backend/
│   ├── src/
│   │   ├── index.js        # Express app
│   │   ├── routes/
│   │   │   ├── auth.js     # Регистрация, вход, refresh
│   │   │   ├── user.js     # Профиль, dashboard
│   │   │   ├── payments.js # ЮKassa: создание платежа, webhook
│   │   │   ├── vpn.js      # Конфиг, QR, статус
│   │   │   ├── admin.js    # Управление пользователями
│   │   │   └── promo.js    # Промокоды
│   │   ├── services/
│   │   │   ├── remnawave.js # Интеграция с Remnawave API
│   │   │   └── payments.js  # Логика платежей + webhook
│   │   └── middleware/
│   │       └── auth.js     # JWT верификация
│   └── prisma/
│       └── schema.prisma   # Схема БД
├── nginx/
│   └── nginx.conf          # Reverse proxy + SSL
├── docker-compose.yml
└── .env.example
```

## 🚀 Быстрый старт

### 1. Клонируйте и настройте переменные

```bash
cp .env.example .env
nano .env  # Заполните все переменные
```

### 2. Заполните `.env`

Обязательно укажите:
- `YOOKASSA_SHOP_ID` и `YOOKASSA_SECRET_KEY` — из кабинета ЮKassa
- `REMNAWAVE_API_URL` — URL вашей панели Remnawave
- `REMNAWAVE_API_TOKEN` — API токен из Remnawave
- `JWT_SECRET` — длинная случайная строка (минимум 32 символа)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — данные для входа в админку

### 3. Запуск через Docker

```bash
docker-compose up -d
```

Это поднимет:
- PostgreSQL на порту 5432
- Backend API на порту 4000
- Frontend на порту 3000
- Nginx на 80/443

### 4. SSL сертификаты (Let's Encrypt)

```bash
# Установите certbot
apt install certbot

# Получите сертификат
certbot certonly --standalone -d yourdomain.com

# Скопируйте в nginx/ssl/
cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/
```

### 5. Настройте домен в nginx.conf

```nginx
server_name yourdomain.com www.yourdomain.com;
```

---

## 🔗 Настройка Remnawave

1. Откройте панель Remnawave
2. Перейдите в **Settings → API**
3. Скопируйте **API Token**
4. Вставьте в `.env`:
   ```
   REMNAWAVE_API_URL=https://your-panel.com/api
   REMNAWAVE_API_TOKEN=ваш-токен
   ```

---

## 💳 Настройка ЮKassa

1. Зарегистрируйтесь на [yookassa.ru](https://yookassa.ru)
2. В личном кабинете → **Настройки → API**
3. Скопируйте **shopId** и **секретный ключ**
4. Настройте **Webhook**: `https://yourdomain.com/api/payments/webhook`
   - Событие: `payment.succeeded`

---

## 👤 Доступ к страницам

| URL | Описание |
|-----|---------|
| `/` | Главная (лендинг) |
| `/auth/register` | Регистрация |
| `/auth/login` | Вход |
| `/dashboard` | Личный кабинет |
| `/admin` | Админ-панель (только роль ADMIN) |

---

## 🔄 Поток оплаты

```
Пользователь → /dashboard → "Оформить подписку"
    ↓
POST /api/payments/create → ЮKassa создаёт платёж
    ↓
Редирект на страницу оплаты ЮKassa
    ↓
ЮKassa отправляет webhook → POST /api/payments/webhook
    ↓
Сервер верифицирует → обновляет подписку → вызывает Remnawave API
    ↓
Remnawave создаёт клиента → возвращает subscribeUrl
    ↓
Dashboard показывает QR + ссылку подключения ✅
```

---

## 🛠 Локальная разработка (без Docker)

```bash
# Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev

# Frontend (новый терминал)
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## 📊 API Endpoints

### Auth
- `POST /api/auth/register` — Регистрация
- `POST /api/auth/login` — Вход
- `POST /api/auth/refresh` — Обновление токена
- `POST /api/auth/change-password` — Смена пароля

### User
- `GET /api/user/me` — Профиль пользователя
- `GET /api/user/dashboard` — Данные кабинета

### Payments
- `GET /api/payments/plans` — Список тарифов
- `POST /api/payments/create` — Создать платёж
- `POST /api/payments/webhook` — Webhook ЮKassa
- `GET /api/payments/history` — История платежей

### VPN
- `GET /api/vpn/config` — Конфигурация VPN
- `GET /api/vpn/qr` — QR код
- `GET /api/vpn/servers` — Список серверов
- `GET /api/vpn/status` — Статус подписки

### Admin (требует роль ADMIN)
- `GET /api/admin/stats` — Статистика
- `GET /api/admin/users` — Пользователи
- `PUT /api/admin/users/:id/subscription` — Управление подпиской
- `POST /api/admin/promo` — Создать промокод
- `GET /api/admin/promo` — Список промокодов
