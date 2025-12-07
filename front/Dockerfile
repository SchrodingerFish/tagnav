FROM node:20-slim AS builder
WORKDIR /app

# Install dependencies
COPY package*.json ./
# Use Taobao npm registry for faster downloads in China
RUN npm config set registry https://registry.npmmirror.com && \
    npm ci

# Copy source code
COPY . .

# Fix permissions for node_modules binaries (must be after COPY)
RUN chmod -R +x node_modules/.bin || true

# Set API URL to /api for Nginx proxying
ENV NEXT_PUBLIC_API_URL=/api

# Build the application using node directly to avoid permission issues
RUN node node_modules/next/dist/bin/next build

FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]
