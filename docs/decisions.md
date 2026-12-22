# Design decisions

Each entry: the problem, the choice, and what it costs.

## Clicks go through a queue
- **Problem:** writing a row during every redirect slows it down and ties it to the database.
- **Choice:** push an event to BullMQ and let a worker write it.
- **Cost:** analytics lag a little, and a second process must run.

## Cache-aside for redirects
- **Problem:** redirects are read far more often than links change.
- **Choice:** read Redis first, fall back to PostgreSQL, clear the entry on edit or delete.
- **Cost:** in a rare race with a concurrent redirect, an old entry can return and live until its TTL ends.

## Redis is an optimization
- **Problem:** a Redis outage should not take the service down.
- **Choice:** cache, rate limits, denylist and idempotency are skipped when Redis fails.
- **Cost:** during an outage there are no limits, clicks cannot be queued, and logged-out access tokens work until they expire.

## Sliding-window rate limit in Lua
- **Problem:** separate read and write commands race under concurrency.
- **Choice:** one atomic script.
- **Cost:** the logic lives in Lua, outside the JavaScript code.

## Short access token, rotating refresh token
- **Problem:** a stolen long-lived token is valid for a long time.
- **Choice:** 15-minute JWT plus a random refresh token that changes on every use; reuse ends the session.
- **Cost:** the client must refresh one request at a time, and sessions need a database table.

## Idempotency keys
- **Problem:** double clicks and retries create duplicate links.
- **Choice:** a locked, per-user key with a body fingerprint.
- **Cost:** only `POST /api/shorten` supports it; bulk does not.

## API keys stored as HMAC
- **Problem:** a database leak must not expose usable keys.
- **Choice:** store a prefix and an HMAC-SHA256 with a server-side pepper.
- **Cost:** a lost key cannot be recovered, only replaced, and changing the pepper invalidates all keys.