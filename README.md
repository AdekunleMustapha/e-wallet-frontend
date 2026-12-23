# Grey Wallet: e-wallet frontend

React + TypeScript + Vite frontend for the NestJS `e-wallet` backend. It's a mobile-first wallet app: a bottom tab bar on phones and a sidebar on desktop, with a white and grey look.

## Run

```bash
# 1. backend (in ../e-wallet): Postgres + Redis up, migrations run, then
npm run start:dev          # listens on :5000

# 2. frontend
npm install
npm run dev                # http://localhost:5173
```

The backend does not enable CORS. In development, the app calls `/api/v1/...` on its own origin and Vite forwards `/api` to `http://localhost:5000` (see `vite.config.ts`). To point it at another backend, set `BACKEND_URL` in `.env.local`. For a production build served from a different origin, either enable CORS on the backend or serve both behind one reverse proxy.

## Screens and endpoints

| Screen | Route | Backend calls |
|---|---|---|
| Welcome / Sign in / Register (4 steps) | `/welcome`, `/sign-in`, `/register` | `POST /person`, `GET /person?searchQuery=`, `GET /city/states`, `GET /city?state=` |
| Home: balance card, quick actions, KYC progress, recent docs | `/` | `GET /wallets/:id`, `GET /document?personId=` |
| Verify: NIN, BVN, tier ladder | `/verify` | `PATCH /person/:id/link-nin`, `/link-bvn`, `/upgrade-tier` |
| Documents | `/documents` | `GET/POST /document`, `PATCH/DELETE /document/:id`, `GET /document-type` |
| Profile | `/me` | `GET /person/:id` |
| Admin: overview, customers, document review, document types | `/admin/...` | `GET /health`, `GET /person` (search, filters, sort, paging), `PATCH /document/:id {verified}`, `/document-type` CRUD |

## Known gaps (waiting on the backend)

- **No login endpoint.** Sign-in finds the account by email or phone, and the password is not checked. Swap `SignInPage`'s mutation for `POST /auth/login` once it exists.
- **No roles or guards.** The admin console is open to every signed-in user.
- **NIN/BVN status isn't returned** by `GET /person`. The app remembers it on the device after a successful link, or after a 409 "already linked".
- **The wallet can only be fetched by its own id**, and the backend has no `wallets` migration yet. Users paste a wallet ID on the balance card.
- **`verified=false`** on `GET /document` is parsed as `true` (`Boolean("false")`), and **`tier`** on `GET /person` fails `@IsEnum` as a query string. The app filters verified status on the client and doesn't send `tier`.
- **`unwrap()` imports `NotFoundError` from `rxjs`**, so domain not-found errors come back as 500 instead of 404.
