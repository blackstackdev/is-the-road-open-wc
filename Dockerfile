FROM node:22.17.1-bookworm-slim AS web-build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22.17.1-bookworm-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8080 \
    ROAD_AGENT_MODE=mock \
    GEMINI_MODEL=gemini-3.5-flash

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY agent ./agent
RUN python3 -m pip install --break-system-packages --no-cache-dir ./agent

COPY package.json package-lock.json ./
COPY scripts ./scripts
COPY data ./data
COPY public ./public
COPY --from=web-build /app/dist ./dist

RUN chown -R node:node /app
USER node

EXPOSE 8080
CMD ["sh", "-c", "python3 -m uvicorn road_agent.api:app --app-dir agent --host 0.0.0.0 --port ${PORT:-8080}"]
