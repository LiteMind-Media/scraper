# Multi-stage Dockerfile to build and run the Next.js app in production
# Use a slim base image for smaller footprint

# ---- Build stage ----
FROM node:18-alpine AS builder
WORKDIR /app

# Install OS deps if needed (none currently)
# Copy package manifests and install deps
COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
RUN if [ -f package-lock.json ]; then npm ci; \
    elif [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
    elif [ -f pnpm-lock.yaml ]; then npm i -g pnpm && pnpm i --frozen-lockfile; \
    else npm i; fi

# Copy source and build
COPY . .
RUN npm run build

# ---- Runtime stage ----
FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# Copy only necessary files from builder
COPY --from=builder /app/package.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

# If using next/image with sharp, copy node_modules; otherwise install production deps
# For simplicity, copy node_modules from builder
COPY --from=builder /app/node_modules ./node_modules

# Expose port and set command
EXPOSE 3000
USER nextjs
CMD ["npm", "run", "start"]
