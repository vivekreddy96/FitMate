# Build frontend stage
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Run backend stage
FROM node:20-alpine
WORKDIR /app
COPY backend/package*.json ./backend/
RUN npm ci --prefix backend --only=production
COPY backend/ ./backend/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

EXPOSE 5005
ENV NODE_ENV=production
ENV PORT=5005

CMD ["node", "backend/server.js"]
