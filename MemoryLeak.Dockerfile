FROM mirror.gcr.io/library/node:26.15.0-alpine3.24@sha256:5ad993aa6dbdfde1ee44f2e9d3cfba127e9985815965d4269b7ade77b54a8392 AS base

ARG BUN_VERSION=1.4.5

SHELL ["/bin/ash", "-o", "pipefail", "-c"]

COPY scripts/docker/install-bun.sh /usr/local/bin/install-bun
RUN apk add --no-cache \
    bash=5.3.9-r1 \
    ca-certificates=20261020-r0 \
    chromium=158.0.8127.107-r0 \
    curl=8.23.0-r0 \
    dbus=1.16.6-r0 \
    freetype=2.14.3-r0 \
    harfbuzz=13.2.1-r0 \
    libx11=1.8.14-r0 \
    libxcomposite=0.4.7-r0 \
    libxdamage=1.1.7-r0 \
    libxext=1.3.7-r0 \
    nss=3.133-r0 \
    font-freefont=20120503-r4 \
    xvfb=21.1.26-r0 \
    && install-bun "${BUN_VERSION}"

ENV BUN_INSTALL=/root/.bun
ENV PATH="/root/.bun/bin:$PATH"

ENV DISPLAY=:99 \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser \
    PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    REACT_APP_MAIN_LANGUAGE=en \
    REACT_APP_FALLBACK_LANGUAGE=uk

WORKDIR /app


FROM base AS build

COPY package.json bun.lock* check-node-version.js ./
RUN bun install --frozen-lockfile


FROM base AS final

WORKDIR /app
COPY --from=build /app/node_modules ./node_modules

COPY tests/memory-leak tests/memory-leak
COPY src/config/i18n-config.js ./src/config/i18n-config.js
COPY src/i18n/localization.json ./src/i18n/localization.json

# The probe docker-compose.memory-leak.yml runs, carried by the image (issue #139).
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 CMD ["chromium-browser", "--version"]

CMD ["sleep","infinity"]
