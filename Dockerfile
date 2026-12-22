FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production TICKETS_FILE=/data/tickets.json PORT=3000
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/data/seed.json ./data/seed.json
COPY package.json ./
VOLUME /data
EXPOSE 3000
CMD ["node", "server/index.ts"]
