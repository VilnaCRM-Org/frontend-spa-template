/* global __ENV */

import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3001';

export const options = {
  vus: Number(__ENV.VUS || 2),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1500'],
  },
};

export default function errorPageFlow() {
  const page = http.get(`${baseUrl}/server-error`);

  check(page, {
    'server error page loads': (result) => result.status === 200,
    'server error page has html': (result) => result.headers['Content-Type']?.includes('text/html'),
  });

  sleep(1);
}
