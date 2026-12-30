# syntax=docker/dockerfile:1

# One image that serves the API and the web build of the app on port 4000.
# The API's lint, typecheck and tests, and the app's typecheck, run during the build,
# so an image cannot be built from failing code.
#   docker build -t pacific-games .
#   docker run -p 4000:4000 pacific-games

# Stage 1: check the API and install its production dependencies.
FROM node:22-slim AS server
WORKDIR /src/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/ ./
RUN npm run lint && npm run typecheck && npm test && npm prune --omit=dev

# Stage 2: typecheck the app and export its web build.
# The app imports server/src/rules.ts and types.ts, so the server sources sit beside it.
FROM node:22-slim AS web
WORKDIR /src/mobile
COPY mobile/package.json mobile/package-lock.json ./
RUN npm ci
COPY server/src/ /src/server/src/
COPY mobile/ ./
RUN npm run typecheck && npx expo export --platform web --output-dir dist

# Stage 3: runtime. Node runs the TypeScript sources directly (type stripping), so no build step or tsx.
FROM node:22-slim
ENV NODE_ENV=production \
    PORT=4000 \
    WEB_DIR=/app/web \
    DB_PATH=/app/data/pacific.db \
    NODE_NO_WARNINGS=1
WORKDIR /app/server
COPY --from=server /src/server/package.json ./
COPY --from=server /src/server/node_modules ./node_modules
COPY --from=server /src/server/src ./src
COPY --from=web /src/mobile/dist /app/web
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "src/index.ts"]
