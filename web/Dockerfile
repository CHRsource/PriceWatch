# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Build arguments for Vite
ARG VITE_API_URL=/api/v1
ARG VITE_ENABLE_MOCKS=false
ARG VITE_ENABLE_SSE=true

# Set as environment variables for Vite
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_ENABLE_MOCKS=$VITE_ENABLE_MOCKS
ENV VITE_ENABLE_SSE=$VITE_ENABLE_SSE

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build application
RUN npm run build

# Remove mockServiceWorker.js from production build (only needed for development)
RUN rm -f /app/dist/mockServiceWorker.js

# Production stage with nginx
FROM nginx:alpine

# Copy built application from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget --quiet --tries=1 --spider http://localhost:80/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
