// End-to-end check of a running API. Usage: npm run smoke  (the API and the worker must be running)
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY; // optional: enables the bulk check
const PASSWORD = 'correct horse battery';
const unique = Date.now().toString(36);

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? `  -> ${detail}` : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const send = async (method, path, { token, cookie, body, headers = {} } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    redirect: 'manual',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: `refresh_token=${cookie}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // the answer is not JSON
  }
  const refreshCookie = (res.headers.getSetCookie?.() ?? []).find((c) => c.startsWith('refresh_token='));
  return {
    status: res.status,
    headers: res.headers,
    json,
    refreshCookie,
    refreshValue: refreshCookie?.split(';')[0].split('=')[1],
  };
};

// A 429 means the request never reached the handler, so trying again is safe.
const call = async (method, path, options = {}) => {
  for (let attempt = 0; ; attempt += 1) {
    const result = await send(method, path, options);
    if (result.status !== 429 || attempt >= 2) return result;
    const seconds = Math.min(Number(result.headers.get('retry-after')) || 60, 70);
    console.log(`      rate limited on ${method} ${path}, waiting ${seconds}s...`);
    await sleep((seconds + 1) * 1000);
  }
};

// Stops the run with a clear message when a step we depend on fails.
const need = (res, what) => {
  if (res.status === 429) throw new Error('Rate limited (429): wait one minute and run again.');
  if (!res.json) throw new Error(`${what} failed with status ${res.status}`);
  return res;
};

const register = (label) =>
  call('POST', '/api/auth/register', {
    body: { name: label, email: `${label}${unique}@example.com`, password: PASSWORD },
  });

const main = async () => {
  console.log(`Checking ${BASE}\n`);

  const badJson = await call('POST', '/api/shorten', { body: '{bad json' });
  check('malformed JSON gets a generic 400', badJson.status === 400 && badJson.json?.error === 'Invalid JSON body');
  check(
    'security headers are set and X-Powered-By is hidden',
    badJson.headers.get('x-content-type-options') === 'nosniff' && !badJson.headers.get('x-powered-by')
  );

  const alice = need(await register('alice'), 'register alice');
  const tokenA = alice.json.accessToken;
  check('register returns 201 and an access token', alice.status === 201 && !!tokenA);
  check('the refresh token is never in the response body', !('refreshToken' in alice.json));
  check(
    'the refresh token travels in an HttpOnly cookie limited to /api/auth',
    /HttpOnly/i.test(alice.refreshCookie ?? '') && /Path=\/api\/auth/i.test(alice.refreshCookie ?? '')
  );

  const me = await call('GET', '/api/auth/me', { token: tokenA });
  check(
    'me returns the user, without a hash, and is never cached',
    me.status === 200 && me.json?.email === `alice${unique}@example.com` &&
      !JSON.stringify(me.json).includes('passwordHash') && me.headers.get('cache-control') === 'no-store'
  );
  check('me without a token is 401', (await call('GET', '/api/auth/me')).status === 401);

  const key = crypto.randomUUID();
  const link = { token: tokenA, headers: { 'Idempotency-Key': key }, body: { url: 'https://example.com/smoke' } };
  const first = need(await call('POST', '/api/shorten', link), 'shorten');
  const second = await call('POST', '/api/shorten', link);
  const code = first.json.code;
  check('shorten returns 201 and a code', first.status === 201 && !!code);
  check(
    'the same Idempotency-Key replays the same link',
    second.json?.code === code && second.headers.get('idempotent-replayed') === 'true'
  );
  const changed = await call('POST', '/api/shorten', { ...link, body: { url: 'https://example.com/other' } });
  check('the same key with another body is 422', changed.status === 422);

  const redirect = await call('GET', `/${code}`);
  check(
    'the short link redirects with 302',
    redirect.status === 302 && redirect.headers.get('location') === 'https://example.com/smoke'
  );

  const list = await call('GET', '/api/urls?limit=5', { token: tokenA });
  const newest = list.json?.items?.[0];
  check(
    'my links lists the new link first, without internal ids',
    list.status === 200 && newest?.code === code && !('id' in newest) && !('userId' in newest)
  );

  let clicks = 0;
  for (let i = 0; i < 16 && clicks < 1; i += 1) {
    await sleep(500);
    clicks = (await call('GET', `/api/analytics/${code}`, { token: tokenA })).json?.totalClicks ?? 0;
  }
  check('the click was recorded (the worker must be running)', clicks >= 1);

  const bob = need(await register('bob'), 'register bob');
  const tokenB = bob.json.accessToken;
  check('another user cannot edit my link (403)', (await call('PATCH', `/api/urls/${code}`, { token: tokenB, body: { isActive: false } })).status === 403);
  check('another user cannot read my analytics (404)', (await call('GET', `/api/analytics/${code}`, { token: tokenB })).status === 404);
  check('an anonymous visitor cannot read them either (404)', (await call('GET', `/api/analytics/${code}`)).status === 404);

  const alias = `smoke${unique}`;
  const patched = await call('PATCH', `/api/urls/${code}`, { token: tokenA, body: { customAlias: alias } });
  check('I can set a custom alias', patched.status === 200 && patched.json?.customAlias === alias);
  check('the alias redirects', (await call('GET', `/${alias}`)).status === 302);
  await call('PATCH', `/api/urls/${code}`, { token: tokenA, body: { isActive: false } });
  check('a disabled link answers 410 at once', (await call('GET', `/${code}`)).status === 410);

  const rotated = await call('POST', '/api/auth/refresh', { cookie: alice.refreshValue });
  check(
    'refresh issues a new access token and rotates the cookie',
    rotated.status === 200 && !!rotated.json?.accessToken && !!rotated.refreshValue && rotated.refreshValue !== alice.refreshValue
  );
  check('reusing the old refresh token is rejected (401)', (await call('POST', '/api/auth/refresh', { cookie: alice.refreshValue })).status === 401);
  check('that reuse ends the whole session', (await call('POST', '/api/auth/refresh', { cookie: rotated.refreshValue })).status === 401);

  const wrong = await call('POST', '/api/auth/login', { body: { email: `alice${unique}@example.com`, password: 'wrong password' } });
  check('a wrong password is a generic 401', wrong.status === 401 && wrong.json?.error === 'Invalid email or password');

  const login = need(await call('POST', '/api/auth/login', { body: { email: `alice${unique}@example.com`, password: PASSWORD } }), 'login');
  const out = await call('POST', '/api/auth/logout', { token: login.json.accessToken, cookie: login.refreshValue });
  check('logout answers 204', out.status === 204);
  check('the access token stops working right after logout', (await call('GET', '/api/auth/me', { token: login.json.accessToken })).status === 401);

  check('deleting my link answers 204', (await call('DELETE', `/api/urls/${code}`, { token: tokenA })).status === 204);
  check('a deleted link answers 404', (await call('GET', `/${code}`)).status === 404);

  if (API_KEY) {
    const bulk = await call('POST', '/api/shorten/bulk', {
      headers: { 'x-api-key': API_KEY },
      body: { urls: ['https://example.com/bulk-1', 'not a url'] },
    });
    check('bulk creates the valid link and reports the invalid one', bulk.status === 201 && bulk.json?.created === 1 && bulk.json?.failed === 1, JSON.stringify(bulk.json));
  } else {
    console.log('SKIP  bulk (set API_KEY to check it)');
  }

  console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
  process.exitCode = failed === 0 ? 0 : 1;
};

main().catch((err) => {
  console.error(`\nStopped: ${err.message}`);
  process.exitCode = 1;
});