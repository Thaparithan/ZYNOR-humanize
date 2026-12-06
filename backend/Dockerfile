# ZYNOR HUMANIZE API — Production Cloud Run Dockerfile
FROM node:24-alpine AS base
WORKDIR /app

# Install production dependencies only
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Copy application source
COPY src ./src
COPY scripts ./scripts

# Run as non-root user for container hardening
RUN addgroup -S zynor && adduser -S zynor -G zynor && chown -R zynor:zynor /app
USER zynor

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/v1/health || exit 1

CMD ["node", "src/server.js"]
