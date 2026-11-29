import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const SCENARIO = __ENV.SCENARIO || 'redirect';
const RATE = Number(__ENV.RATE) || 100;
const HOLD = Number(__ENV.HOLD) || 60; // seconds at the full rate

const rand = (max) => Math.floor(Math.random() * max);

// A different fake client address for every request, so the per-IP rate limiter
// does not block the test. It works only when Express trusts one proxy.
const fakeIp = () => `10.${rand(250)}.${rand(250)}.${1 + rand(250)}`;
const headers = () => ({ 'Content-Type': 'application/json', 'X-Forwarded-For': fakeIp() });

const ramp = (rate, fn) => ({
  executor: 'ramping-arrival-rate',
  exec: fn,
  startRate: 1,
  timeUnit: '1s',
  preAllocatedVUs: 200,
  maxVUs: 5000,
  stages: [
    { target: Math.max(1, Math.round(rate)), duration: '10s' },
    { target: Math.max(1, Math.round(rate)), duration: `${HOLD}s` },
    { target: 0, duration: '5s' },
  ],
});

const scenarios =
  SCENARIO === 'mixed'
    ? {
        redirect: ramp(RATE * 0.9, 'redirect'),
        shorten: ramp(RATE * 0.08, 'shorten'),
        analytics: ramp(RATE * 0.02, 'analytics'),
      }
    : { [SCENARIO]: ramp(RATE, SCENARIO) };

export const options = {
  scenarios,
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  // The test stops by itself when the server can no longer cope.
  thresholds: {
    checks: [{ threshold: 'rate>0.99', abortOnFail: true, delayAbortEval: '15s' }],
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '15s' }],
    http_req_duration: [{ threshold: 'p(95)<500', abortOnFail: true, delayAbortEval: '15s' }],
  },
};

export function setup() {
  const email = `load${Date.now()}@example.com`;
  const password = 'correct horse battery';

  http.post(`${BASE}/api/auth/register`, JSON.stringify({ name: 'Load', email, password }), {
    headers: headers(),
  });
  const link = http.post(`${BASE}/api/shorten`, JSON.stringify({ url: 'https://example.com/load' }), {
    headers: headers(),
  });
  if (link.status !== 201) throw new Error(`setup failed: shorten returned ${link.status}`);

  return { email, password, code: __ENV.CODE || link.json('code') };
}

export function redirect(data) {
  const res = http.get(`${BASE}/${data.code}`, {
    redirects: 0,
    headers: { 'X-Forwarded-For': fakeIp() },
  });
  check(res, { 'redirect is 302': (r) => r.status === 302 });
}

export function login(data) {
  const res = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: data.email, password: data.password }),
    { headers: headers() }
  );
  check(res, { 'login is 200': (r) => r.status === 200 });
}

const HOSTS = ['example.com', 'example.org', 'example.net'];

export function shorten() {
  const url = `https://${HOSTS[rand(HOSTS.length)]}/p/${exec.scenario.iterationInTest}`;
  const res = http.post(`${BASE}/api/shorten`, JSON.stringify({ url }), { headers: headers() });
  check(res, { 'shorten is 201': (r) => r.status === 201 });
}

export function analytics(data) {
  const res = http.get(`${BASE}/api/analytics/${data.code}`, {
    headers: { 'X-Forwarded-For': fakeIp() },
  });
  check(res, { 'analytics is 200': (r) => r.status === 200 });
}