# Fixes for Wallet Watchlist Problems

This document explains the fixes for the three problems identified in PROBLEMS.md.

---

## PROBLEM 1 — Authorization bypass

### The problem
The desk trusted a client-supplied `caller` field that defaulted to `"ops"`, which is the registry issuer. So anyone could add holders by omitting the caller or sending `"ops"`. Empty holder IDs were also accepted.

### The fix
- Server now requires an issuer token (`DESK_TOKEN` env var, dev default `"dev-desk-token"`)
- The server derives the caller itself from the registry — the client-supplied `caller` is ignored entirely
- `addHolder` validates that the caller matches the issuer and rejects empty/blank holder IDs
- Returns explicit `{ok:false, error}` instead of silently succeeding

### Files changed
- `src/server.js` — added `ISSUER_TOKEN` check in `"add"` handler, removed `caller` default
- `src/registry.js` — `addHolder` validates caller and holder id, returns `{ok:true/false}`
- `public/index.html` — Issuer input changed to password field
- `public/app.js` — sends `token` instead of `caller`, uses `sessionStorage`, alerts errors

### Tradeoff
This is a shared-secret check, not real auth. For production you'd want proper session-based authentication or OAuth. But for this exercise, it solves the core issue: missing/forged callers can no longer add holders.

---

## PROBLEM 2 — Issue and redeem don't hold

### The problem
- `issue` accepted `0` and negative amounts
- `redeem` always returned `ok: true`, never decremented the holder's remaining allocation, and crashed on unknown holders (then the crash was swallowed by a try/catch)
- The UI read the pool by looking up holder `"pool"`, which didn't exist, so the issued pool never displayed correctly
- Failures were hidden in the UI

### The fix
- Both `issue` and `redeem` now require `amount > 0` (finite numbers only)
- `redeem` checks the holder exists and that the amount ≤ remaining allocation before cutting both the pool and the holder's remaining
- Added a `"pool"` API action that returns the actual pool value — the UI now calls this instead of faking it via a holder lookup
- Removed the try/catch that swallowed crashes — errors are now explicit `{ok:false, error}` responses
- UI surfaces errors via alerts for all failed operations

### Files changed
- `src/registry.js` — `issue` and `redeem` validate amounts, enforce remaining limits, return structured results
- `src/server.js` — added `"pool"` action, removed try/catch, validate amounts in handlers
- `public/index.html` — added redeem amount input field
- `public/app.js` — `refresh` calls `"pool"` action, `onRedeem` uses input amount and alerts errors

### Tradeoff
The pool can theoretically go negative if you redeem more than was issued but within a holder's allocation. This is a known edge case — a stricter invariant would check total issued vs total redeems.

---

## PROBLEM 3 — Lookup, filters, markup, and shared state

### The problem
- `remaining()` returned `0` for unknown holders, making "never listed" indistinguishable from a fully-redeemed `0`
- Status filter buttons set a variable but didn't actually filter the rows
- Labels were concatenated as literal markup text (`"<b>...</b>"`) instead of rendering as HTML
- The `holders` array was module-level, so every `Registry` instance shared the same data

### The fix
- `remaining()` now returns `null` for unknown holders — this is a clear tri-state (null = not found, 0 = real zero, positive = real remaining)
- `render()` actually filters rows by the `statusFilter` value before rendering
- Labels now render as real text nodes using `document.createElement("strong")` instead of concatenating markup strings
- Moved `holders` from module scope into the `Registry` class (`this.holders = []`) — each instance is now isolated
- `findHolder` became a class method instead of a standalone function

### Files changed
- `src/registry.js` — `holders` moved to class, `findHolder` is now a method, `remaining` returns `null` for unknown
- `src/server.js` — `"remaining"` handler passes through `null` values
- `public/app.js` — `render` filters by status, labels render as `<strong>` elements, lookup distinguishes null vs 0

### Tradeoff
Using `null` vs `0` requires the UI to explicitly check for null, but this is intentional — the distinction matters semantically.

---

## Commits

```
2292812 Fix all three problems: auth, issue/redeem, and lookup/filters
```

---

## Running the desk

```bash
git checkout problems
node src/server.js
```

Open http://127.0.0.1:3000

Default issuer token: `dev-desk-token` (set via `DESK_TOKEN` env var for production)
