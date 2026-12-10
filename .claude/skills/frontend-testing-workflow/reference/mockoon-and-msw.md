# Mockoon And MSW

## E2E Mocking

Playwright E2E tests run against the `prod` container with the `mockoon`
service from `docker-compose.yml` serving the REST API responses. Keep
scenario data explicit so failures can be reproduced.

## Integration Mocking

Integration tests (`make test-integration`) run in the jsdom Jest environment
with the MSW node server from `tests/integration/mocks/server.ts`.
`tests/integration/setup.ts` starts it with `onUnhandledFrame: 'error'` and
resets handlers after each test, so register the HTTP handlers a test needs
inside that test with `server.use(...)`.

## Rule

Do not hide application bugs by changing mocks first. Confirm the expected API
shape before updating mock data.
