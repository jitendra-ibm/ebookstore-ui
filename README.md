# Book Worm – e-bookstore front end

Responsive React front end for an online bookstore: browse and search the catalogue, view book and author details, manage a wishlist and cart, check out, pay and track orders. It was built step by step with IBM Bob; the plan and sub-task log are in [`../ebookstore-ui-plan.md`](../ebookstore-ui-plan.md).

## Stack

React 19, TypeScript, Vite, MUI 9, React Router 8, TanStack Query, React Hook Form + Zod. Tests use Vitest, Testing Library, axe-core and MSW.

## Setup

Requires Node.js 20 or later.

```powershell
npm install
copy .env.example .env.local   # then edit as needed
npm run dev                    # http://127.0.0.1:5173
```

On Windows PowerShell, if script execution is blocked, use `npm.cmd` instead of `npm`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the backend API. Must be `https://`; `http://` is accepted only for `127.0.0.1`/`localhost`. A path such as `/api/v1` means same-origin. |
| `VITE_ENABLE_MOCKS` | `true` serves the API from in-browser mock handlers (MSW). **Development only; ignored in production builds.** |

`VITE_*` values are bundled into the client. Never put secrets in them. `.env.local` is git-ignored.

### Running without a backend

Set `VITE_ENABLE_MOCKS=true` and `VITE_API_BASE_URL=/api/v1` in `.env.local`, then `npm run dev`.

- Login: any valid e-mail with a password of 8 or more characters.
- Coupon `SAVE100` takes ₹100 off the cart.
- Payment token `tok_declined` is used by the mock gateway to force a declined payment.
- Mock data is kept in `sessionStorage` (dev only) so a page reload keeps your cart, orders and wishlist. No card data or tokens are stored.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Serve the build with the security headers set in `vite.config.ts` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm test` | Run all tests once (`npm run test:watch` to watch) |

## Project layout

```
src/
  api/          typed API client, error mapping, query keys
  app/          providers, router, journey and accessibility tests
  components/   shared UI (layout, BookCover, BookstoreBackdrop, ...)
  features/     auth, catalogue, book-detail, cart, checkout, payment,
                orders, wishlist, writers
  images/       local WebP assets and the central index.ts that exports them
  mocks/        MSW handlers and in-memory data (development only)
  theme/        light and dark MUI themes
  types/ utils/ hooks/ test/
```

## Images

All pictures are local assets imported through `src/images/index.ts` (book covers, author photo, banners, patterns). `BookCover` shows a text-over-pattern fallback if an image fails to load. Large originals are kept outside Git in `image-sources/`.

## Quality and security

- Tests cover forms, cart, filters, protected routes, the full purchase journey and WCAG 2.1 A/AA checks (axe-core).
- `npm audit` reports 0 vulnerabilities at the time of writing.
- Card details are read from uncontrolled inputs, validated and tokenised in `features/payment/gateway.ts` (a mock for now); only the token is sent to the API.
- The production bundle contains no mock code. `vite preview` sends CSP, HSTS and related headers; the real host must send the same headers and serve TLS.
- No secrets in the repository. `.env.local`, logs and `dist/` are git-ignored.

## Known limitations

- The payment gateway and backend are mocks; swap `tokenize()` in `gateway.ts` and set `VITE_API_BASE_URL` for a real API.
- Order status stays `PLACED` in the mock; there is no tracking timeline.
- Responsive layout is built on MUI breakpoints. Check it in a browser at 360, 768 and 1280 px.
- No container image is provided. If one is added, use a Red Hat UBI minimal base from `registry.redhat.io`, run as non-root and scan it.
