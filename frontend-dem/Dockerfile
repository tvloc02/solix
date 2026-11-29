# Stage 1: Cài dependencies và build Next.js
FROM node:20-alpine AS builder
WORKDIR /app

# Biến để phân biệt build trong Docker (cho next.config.js)
ARG FRONTEND_IN_DOCKER=true
ENV FRONTEND_IN_DOCKER=$FRONTEND_IN_DOCKER

# Biến môi trường public cho frontend (dùng trong bundle client)
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_CHATBOT_API_URL
ENV NEXT_PUBLIC_CHATBOT_API_URL=$NEXT_PUBLIC_CHATBOT_API_URL

# Cài dependencies
COPY package*.json ./
RUN npm ci --legacy-peer-deps

# Copy source và build
COPY . .
RUN npm run build

# Stage 2: Chạy app ở chế độ production
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Đặt lại FRONTEND_IN_DOCKER cho runtime (phòng trường hợp code client cần dùng)
ARG FRONTEND_IN_DOCKER=true
ENV FRONTEND_IN_DOCKER=$FRONTEND_IN_DOCKER

# Truyền tiếp các biến public (không bắt buộc nhưng giúp đồng nhất môi trường)
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_CHATBOT_API_URL
ENV NEXT_PUBLIC_CHATBOT_API_URL=$NEXT_PUBLIC_CHATBOT_API_URL

# Copy các file cần cho runtime
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
# Copy luôn next.config.js để cấu hình runtime đồng nhất với lúc build
COPY --from=builder /app/next.config.js ./next.config.js

EXPOSE 3000

CMD ["npm", "start"]