# syntax=docker/dockerfile:1
FROM node:22-alpine AS builder

RUN corepack enable && corepack prepare pnpm@10 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY index.html vite.config.ts tsconfig*.json env.d.ts components.json ./
COPY public ./public
COPY src ./src

ARG VITE_KEYGEN_VERSION

RUN --mount=type=secret,id=dotenv,target=/app/.env pnpm build

FROM nginx:1.29.5-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
