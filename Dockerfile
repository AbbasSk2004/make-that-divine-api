# syntax=docker/dockerfile:1

# ── Stage 1: builder ─────────────────────────────────────────────────────────
# Installs the full dependency tree (dev tools included) and compiles
# TypeScript to dist/. Nothing from this stage ships except dist/.
FROM node:20-alpine AS builder
WORKDIR /app

# Copy manifests first so dependency installation is cached independently
# of source changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ── Stage 2: production ──────────────────────────────────────────────────────
# Fresh base with only production dependencies and the compiled output.
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist

# Run as the image's unprivileged user, never root.
USER node

# Informational only: Render injects PORT and the server binds 0.0.0.0 on it.
EXPOSE 5000

CMD ["npm", "start"]
