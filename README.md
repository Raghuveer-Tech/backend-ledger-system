# backend - ledger

`backend - ledger` is a Node.js + Express + MongoDB ledger backend built as a double-entry accounting system instead of a simple CRUD app. It records each transfer as immutable debit and credit ledger entries, protects against duplicate processing with idempotency keys, and uses MongoDB transactions plus optimistic locking for concurrent transfer safety.

## Tech Stack

- Node.js
- Express
- MongoDB
- Mongoose
- JSON Web Tokens (`jsonwebtoken@^9.0.3`)
- Zod (`zod@^3.23.2`)
- Nodemailer (`nodemailer@^9.0.3`)
- bcryptjs (`bcryptjs@^3.0.3`)
- Helmet (`helmet@^7.0.0`)
- express-rate-limit (`express-rate-limit@^6.10.0`)
- express-async-errors (`express-async-errors@^3.1.1`)
- cookie-parser (`cookie-parser@^1.4.7`)
- dotenv (`dotenv@^17.4.2`)

## Project Structure

- `src/controllers` — HTTP request handlers and business workflows for auth, accounts, and transactions
- `src/models` — Mongoose schemas for users, accounts, ledger entries, transactions, and JWT blacklist storage
- `src/routes` — Express route definitions for auth, account, and transaction endpoints
- `src/middleware` — authentication, authorization, request validation, and security middleware
- `src/services` — shared logic such as authenticated account balance lookup
- `src/config` — MongoDB connection setup and application constants

## Key Features

- Double-entry ledger accounting with separate `DEBIT` and `CREDIT` ledger entries per transfer
- Idempotency-key duplicate protection for transfer retry safety
- Immutable ledger history enforced at the schema layer
- JWT authentication with logout invalidation via token blacklist
- MongoDB transactions using snapshot isolation to keep transfer operations atomic
- Optimistic locking via `lockVersion` on accounts to detect and retry concurrent transfer conflicts
- Zod validation for request payloads
- Centralized Express error handling
- Rate limiting applied to auth routes
- Helmet security headers enabled globally

## API Endpoints

| Method | Path | Auth Required | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create a new user account and return a JWT cookie + token |
| POST | `/api/auth/login` | No | Authenticate a user and return a JWT cookie + token |
| POST | `/api/auth/logout` | No | Invalidate a JWT by blacklisting it and clearing the cookie |
| POST | `/api/accounts` | Yes | Create a new account for the authenticated user |
| GET | `/api/accounts` | Yes | List all accounts owned by the authenticated user |
| GET | `/api/accounts/balance/:accountId` | Yes | Return the derived balance for the specified user-owned account |
| POST | `/api/transactions` | Yes | Create a transfer with double-entry ledger entries |
| POST | `/api/transactions/system/initial-funds` | Yes (system user only) | Create a system-funded initial transfer |

## Setup Instructions

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file containing at least:
   - `MONGO_URI` — MongoDB connection string
   - `JWT_SECRET` — secret used to sign JWTs
   - `TRANSACTION_DELAY_MS` — optional delay for transfer simulation
   - `EMAIL_USER` — Gmail address used to send notification emails
   - `CLIENT_ID` — Gmail OAuth2 client ID
   - `CLIENT_SECRET` — Gmail OAuth2 client secret
   - `REFRESH_TOKEN` — Gmail OAuth2 refresh token
4. Start the server:
   ```bash
   npm start
   ```
5. For development with automatic restart:
   ```bash
   npm run dev
   ```

### Environment Variables Used

- `MONGO_URI` — used by `src/config/db.config.js` to connect to MongoDB
- `JWT_SECRET` — used by `src/controllers/auth.controller.js` and `src/middleware/auth.middleware.js`
- `TRANSACTION_DELAY_MS` — used by `src/controllers/transaction.controller.js` to delay ledger entry creation for simulation
- `EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN` — used by `src/services/email.service.js` for Nodemailer Gmail OAuth2 email delivery

## Links

- Postman collection: `TODO`
- Architecture diagram: `TODO`

## Engineering Highlights

- The backend uses deliberate double-entry bookkeeping: each transfer writes one `DEBIT` and one `CREDIT` ledger record.
- Idempotency keys prevent duplicate processing when clients retry transfer requests.
- Ledger entries are treated as immutable history rather than a mutable balance field.
- Snapshot transactions plus optimistic `lockVersion` updates protect against concurrent double-spending.

## Known Limitations

- No automated test suite yet
- No admin API to promote a user to a system user; direct DB update is currently required
- No transaction reversal or refund flow implemented
- No pagination support for account or ledger results
- No CI/CD or containerization setup included
