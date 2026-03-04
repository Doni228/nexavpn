FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY prisma ./prisma/
RUN npx prisma generate

COPY src ./src/

EXPOSE 4000

# Миграция БД + запуск
CMD npx prisma migrate deploy && node src/utils/seed.js && node src/index.js
