FROM mirror.gcr.io/library/node:24.11.0-alpine3.21@sha256:0d4cd385375043fc4612c20ede8b240b6b560dfdaef7cdaeff8e440c6a5b8499

ARG BUN_VERSION=1.4.5
ARG MOCKOON_CLI_VERSION=9.2.0

WORKDIR /app

SHELL ["/bin/ash", "-o", "pipefail", "-c"]

COPY scripts/docker/install-bun.sh /usr/local/bin/install-bun
RUN apk add --no-cache curl=8.14.1-r3 \
    && install-bun "${BUN_VERSION}"

ENV BUN_INSTALL=/root/.bun
ENV PATH="/root/.bun/bin:$PATH"

RUN bun add --global "@mockoon/cli@${MOCKOON_CLI_VERSION}"

ARG OPENAPI_SPEC_SHA256=ff19031cc0f8c864f59c03abbb5f79e0f7bf0628af586d01504f5d1f8161fe0a

ADD https://raw.githubusercontent.com/VilnaCRM-Org/user-service/v2.9.2/.github/openapi-spec/spec.yaml /app/data.yaml

RUN echo "${OPENAPI_SPEC_SHA256}  /app/data.yaml" | sha256sum -c - \
    && mockoon-cli import --input /app/data.yaml --output /app/base.json

COPY scripts/docker/mockoon-entrypoint.sh /app/mockoon-entrypoint.sh

HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 CMD ["wget", "-q", "-O", "/dev/null", "http://localhost:8080/api/users"]

CMD ["sh", "/app/mockoon-entrypoint.sh"]
