# ============================================
# Stage 1: Builder (Compiles TypeScript & Prisma Client)
# ============================================
FROM node:20-alpine AS builder

RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY tsconfig.json ./
COPY src ./src/

RUN npx prisma generate && npm run build

# ============================================
# Stage 2: Production Runner (Minimal, Non-Root Image)
# ============================================
FROM node:20-alpine AS production

RUN apk add --no-cache openssl

WORKDIR /app

ENV NODE_ENV=production
ENV TS_NODE_BASEURL=./dist
ENV HOST=0.0.0.0
ENV PORT=3000

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY public ./public

# Drop root privileges (OWASP Docker Hardening)
RUN chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:${PORT}/api/v1/health || exit 1

CMD ["sh", "-c", "npx prisma db push --skip-generate && npm run start"]
