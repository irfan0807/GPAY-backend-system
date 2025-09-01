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
COPY services/user-service/ ./services/user-service/

# Build the application
RUN npm run build

# Expose ports
EXPOSE 3002 50002

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3002/health || exit 1

# Start the service
CMD ["node", "services/user-service/dist/index.js"]