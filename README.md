# EBookStore API

Express 5 and Mongoose API for the [EBookStore client](https://github.com/vss021/ebbok-store).

## Setup

Needs Node 22.12 or newer and MongoDB. A replica set is not required.

```sh
npm install
cp .env.example .env     # set MONGO_URL and JWT_SECRET
npm run seed:books       # optional: 14 public domain sample books
ADMIN_PASSWORD='choose one' npm run create-admin -- --username=asha --email=asha@example.com
npm run dev
```

In PowerShell, set the password first: `$env:ADMIN_PASSWORD = 'choose one'`. To promote an existing user: `npm run create-admin -- --promote=asha`. Sign-up can never create an admin. Both scripts refuse to run when `NODE_ENV=production` unless you add `--allow-production`.

| Variable | Default | Purpose |
|---|---|---|
| `MONGO_URL` | required | MongoDB connection string |
| `MONGO_DB_NAME` | `BOOK_STORE` | Database name, used whatever `MONGO_URL` names |
| `JWT_SECRET` | required | Signs sessions, at least 32 characters |
| `SESSION_DAYS` | `7` | Session length |
| `CLIENT_ORIGINS` | localhost 5173 and 4173 | Sites that may call the API, comma separated |
| `COOKIE_SAMESITE` | `lax` | Use `none` when client and API are on different sites |
| `TRUST_PROXY` | `0` | Proxies in front of the API, `1` on Render |
| `AUTH_RATE_LIMIT` | `20` | Sign-up, login and password attempts per IP per 15 minutes |
| `NODE_ENV`, `PORT` | `development`, `5000` | `production` makes the cookie Secure |

Scripts: `npm start`, `npm run dev`, `npm run lint`, `npm test`. Tests start their own MongoDB. To use an installed one, set `MONGOMS_SYSTEM_BINARY` and `MONGOMS_VERSION`.

## API

Paths start with `/api/v1`. Success is `{ message, data }`, and lists add `pagination`. Failure is `{ message, code, errors? }`, where `errors` maps fields to messages.

| Method and path | Access | Notes |
|---|---|---|
| POST `/user/sign-up` | anyone | `userName, email, password, address` |
| POST `/user/login`, `/user/logout` | anyone | Sets or clears the session cookie |
| GET `/user/getuser` | signed in | |
| PUT `/user/update-address`, `/user/change-password` | signed in | A new password ends other sessions |
| GET `/books/get-allbooks` | anyone | `q, language, minPrice, maxPrice, sort, page, limit` (12, at most 48) |
| GET `/books/get-newbooks`, `/books/get-languages`, `/books/get-book/:bookid` | anyone | |
| POST `/books/add-book`, PUT `/books/update`, DELETE `/books/delete/:bookid` | admin | `update` takes `bookid` in the body |
| GET `/cart/cart-data`, PUT `/cart/add`, `/cart/remove/:bookid` | signed in | `bookid` in the body for `add` |
| GET `/favorite/get`, PUT `/favorite/add`, `/favorite/remove` | signed in | `bookid` in the body |
| POST `/order/place-order` | signed in | Orders the saved cart. Optional `expectedTotal` |
| GET `/order/my-orders` | signed in | `status, page, limit` |
| GET `/order/all-order` | signed in | Every order for an admin, otherwise your own |
| PUT `/order/cancel/:id` | owner | Only while “Order Placed” |
| PUT `/order/order-status/:id` | admin | `Order Placed`, `Out For Delivery`, `Delivered`, `Canceled` (final) |

`GET /health` answers 200 when the database is connected.

## Existing data

Models, collections and fields are those of the first version, so no migration is needed.

- Statuses it stored in other spellings, such as `Dellivered` or `Cenceled`, are read as the correct status and never written again.
- New orders keep the title and price at the time of ordering. Older ones show the book's current details, and get their own copy when that book is edited or deleted.
- `User.orders` is no longer written. Orders are found through `Order.user`.
- The first start builds the indexes and logs any it cannot build.

## Orders without transactions

Emptying the cart is the lock. It succeeds only while the cart is exactly the one that was priced, so a double click creates one order. If saving the orders fails, the cart is put back. If the process dies between the two steps, the reader has to fill the cart again and some of its books may already be ordered.

## Structure

```
server.js           starts and stops the server
src/app.js          middleware and routes, no listen
src/config/         environment and database
src/middleware/     session, roles, validation, CORS, rate limits, errors
src/modules/        users, books, cart, favorites, orders
scripts/            create-admin, seed-books
```
