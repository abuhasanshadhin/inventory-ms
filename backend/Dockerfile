# ─── Stage 1: Build React frontend ───
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --legacy-peer-deps
COPY frontend/ .
ENV REACT_APP_API_URL=/api
RUN npm run build

# ─── Stage 2: Build NestJS backend ───
FROM node:20-alpine AS backend-builder

WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --legacy-peer-deps
COPY backend/ .
RUN npm run build

# ─── Stage 3: Production ───
FROM node:20-alpine

WORKDIR /app

# Copy backend production deps
COPY backend/package*.json ./
RUN npm install --omit=dev --legacy-peer-deps

# Copy built backend
COPY --from=backend-builder /app/backend/dist ./dist

# Copy built frontend into public/ (served by NestJS)
COPY --from=frontend-builder /app/frontend/build ./public

# Create data directory for SQLite persistence
RUN mkdir -p /app/data

EXPOSE 3001

ENV DB_PATH=/app/data/inventory.db
ENV NODE_ENV=production

CMD ["node", "dist/src/main"]
