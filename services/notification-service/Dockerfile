FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci --only=production

# Copy shared dependencies
COPY shared/ ./shared/

# Copy service-specific files
COPY services/notification-service/ ./services/notification-service/

# Build the application
RUN npm run build

# Expose ports
EXPOSE 3006 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3006/health || exit 1

# Start the service
CMD ["node", "services/notification-service/dist/index.js"]