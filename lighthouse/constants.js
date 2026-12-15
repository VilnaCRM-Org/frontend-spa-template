const { resolve } = require('path');
const dotenv = require('dotenv');
const dotenvExpand = require('dotenv-expand');

dotenvExpand.expand(dotenv.config({ path: resolve(__dirname, '../.env'), quiet: true }));

const baseUrl =
  process.env.LHCI_TARGET_URL ||
  process.env.REACT_APP_PROD_CONTAINER_API_URL ||
  process.env.REACT_APP_PROD_HOST_API_URL ||
  'http://localhost:3001';

const target = /^https?:\/\/[^/]/.test(baseUrl) && URL.canParse(baseUrl) ? new URL(baseUrl) : null;

const hasForbiddenPart =
  target !== null &&
  [target.search, target.hash, target.username, target.password].some((part) => part !== '');

if (target === null || hasForbiddenPart) {
  throw new Error(
    'Lighthouse needs an absolute http(s) target URL without a query, fragment or credentials; ' +
      'the configured target was rejected and is not echoed because it may carry a secret'
  );
}

const normalizedBaseUrl = `${target.origin}${target.pathname}`.replace(/\/+$/, '');

const pages = [
  '',
  '/forbidden',
  '/server-error',
  '/example/example-list',
  '/privacy-policy',
  '/terms-of-use',
  '/definitely-not-a-route',
].map((route) => `${normalizedBaseUrl}${route}`);

module.exports = {
  baseUrl: normalizedBaseUrl,
  pages,
};
