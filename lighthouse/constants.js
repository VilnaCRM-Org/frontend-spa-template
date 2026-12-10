const { resolve } = require('path');
const dotenv = require('dotenv');
const dotenvExpand = require('dotenv-expand');

dotenvExpand.expand(dotenv.config({ path: resolve(__dirname, '../.env'), quiet: true }));

const baseUrl =
  process.env.LHCI_TARGET_URL ||
  process.env.REACT_APP_PROD_CONTAINER_API_URL ||
  process.env.REACT_APP_PROD_HOST_API_URL ||
  'http://localhost:3001';

if (!/^https?:\/\/[^/]/.test(baseUrl)) {
  throw new Error(`Lighthouse needs an absolute http(s) target URL, got "${baseUrl}"`);
}

const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');

const pages = ['', '/forbidden', '/server-error', '/definitely-not-a-route'].map(
  (route) => `${normalizedBaseUrl}${route}`
);

module.exports = {
  baseUrl: normalizedBaseUrl,
  pages,
};
