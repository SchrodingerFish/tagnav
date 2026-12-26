FROM node:24-slim AS builder
WORKDIR /app

ARG NPM_REGISTRY=https://registry.npmmirror.com

# Install dependencies
COPY package*.json ./
RUN npm config set registry ${NPM_REGISTRY} && \
    npm ci

# Copy source code
COPY . .

# Client requests go through Nginx's same-origin /api proxy
ENV NEXT_PUBLIC_API_URL=/api
# Rewrites and SSR fetch the backend inside the Docker network
ENV BACKEND_URL=http://backend:8080

RUN npm run build

FROM node:24-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]
