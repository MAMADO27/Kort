# API reference

Base URL in development: `http://localhost:3000`. Bodies are JSON.

Errors look like `{ "error": "message" }`. Signed-in requests send `Authorization: Bearer <accessToken>`.

| Status | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Missing, invalid or expired credentials |
| 403 | Not your link, or origin not allowed |
| 404 | Not found |
| 409 | Conflict (alias, email, key limit, request in progress) |
| 410 | Link disabled or expired |
| 422 | Idempotency key reused with a different body |
| 429 | Rate limited, see `Retry-After` |

## Links

### `POST /api/shorten`
Auth: optional. With a token, the link belongs to you.

```json
{ "url": "https://example.com/page", "customAlias": "promo" }
```
`201` returns `{ "shortUrl": "...", "code": "..." }`. `customAlias` is optional.

Optional header `Idempotency-Key` (8 to 128 letters, digits, `-`, `_`): a repeat with the same body returns the first response with `Idempotent-Replayed: true`. Kept for 2 hours.

### `POST /api/shorten/bulk`
Auth: header `x-api-key`.

```json
{ "urls": ["https://example.com/a", "not a url"] }
```
```json
{ "total": 2, "created": 1, "failed": 1,
  "results": [
    { "index": 0, "status": "created", "code": "abc1234", "shortUrl": "..." },
    { "index": 1, "status": "failed", "error": "Invalid URL format" }
  ] }
```
Up to 500 URLs. `201` if at least one was created, otherwise `400`.

### `GET /:code`
`302` to the destination. `404` unknown, `410` disabled or expired.

### `GET /api/urls?limit=20&cursor=...`
Auth: token. Your links, newest first. `limit` is 1 to 100.

```json
{ "items": [ { "code": "", "customAlias": null, "shortUrl": "", "longUrl": "", "isActive": true,
               "expiresAt": null, "createdAt": "", "clickCount": 0 } ],
  "nextCursor": null }
```

### `PATCH /api/urls/:code`
Auth: token, owner only. Body: `isActive` and/or `customAlias` (`null` removes the alias).

### `DELETE /api/urls/:code`
Auth: token, owner only. `204`. The link's clicks are deleted too.

### `GET /api/analytics/:code`
Returns `totalClicks`, `clicksByDay`, `country`, `device`, `browser`. An owned link answers `404` to everyone except its owner. Guest links are readable by code.

## Accounts

| Endpoint | Auth | Result |
|---|---|---|
| `POST /api/auth/register` `{ name, email, password }` | none | `201 { user, accessToken }` and refresh cookie |
| `POST /api/auth/login` `{ email, password }` | none | `200 { user, accessToken }` and refresh cookie |
| `POST /api/auth/refresh` | cookie | `200 { accessToken }`, cookie rotates |
| `POST /api/auth/logout` | optional token and cookie | `204` |
| `POST /api/auth/logout-all` | token | `204` |
| `GET /api/auth/me` | token | `200 { id, email, name, createdAt }` |

Passwords are 8 to 128 characters.

## API keys

| Endpoint | Auth | Result |
|---|---|---|
| `POST /api/keys` `{ name, expiresInDays }` | token | `201 { name, prefix, key, createdAt, expiresAt }`. The key is shown once |
| `GET /api/keys` | token | `{ items: [...] }` without secrets |
| `DELETE /api/keys/:prefix` | token | `204` |

`name` is 1 to 60 characters, `expiresInDays` 1 to 365, at most 5 active keys.

## Default rate limits

| Scope | Limit |
|---|---|
| General, per IP | 100 per minute |
| Register and login, per IP | 10 per minute |
| Refresh, per IP | 30 per minute |
| Bulk, per API key | 10 per minute |
| Creating API keys, per IP | 20 per hour |