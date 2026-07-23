# Project Details

## 1. System Overview

This backend implements a ledger system that tracks money transfers as historical journal entries rather than as a mutable balance field. In a banking analogy, every transfer is recorded as a withdrawal from one account and a deposit into another. The system uses a double-entry accounting pattern: each transaction creates two ledger entries (`DEBIT` for the sender and `CREDIT` for the recipient). That means the account balance is derived from ledger history, not stored directly, which helps preserve auditability and prevent silent balance corruption.

## 2. Project Folder Structure (Detailed)

- `src/`
  - `controllers/` — request handlers that coordinate validation, database reads/writes, business logic, and responses.
    - `auth.controller.js` handles registration, login, logout, and JWT cookie issuance.
    - `account.controller.js` handles account creation, listing user accounts, and balance lookup.
    - `transaction.controller.js` handles transfer creation and system-funded transactions.
  - `models/` — Mongoose schemas representing the domain entities.
    - `user.model.js` defines users, password hashing, and system-user flags.
    - `account.model.js` defines accounts, balance aggregation, and optimistic lock versioning.
    - `ledger.model.js` defines immutable ledger entries for debit/credit history.
    - `transaction.model.js` defines transaction metadata, idempotency keys, and statuses.
    - `blackList.model.js` defines a token blacklist used for logout invalidation.
  - `routes/` — Express routes mapping HTTP paths to controller methods.
    - `auth.routes.js` exposes auth endpoints for register/login/logout.
    - `account.routes.js` exposes account creation, listing, and balance lookups.
    - `transaction.routes.js` exposes transfer creation and system initial funds endpoints.
  - `middleware/` — request processing middleware.
    - `auth.middleware.js` verifies JWTs, blacklists tokens, and protects routes.
    - `validate.middleware.js` validates payloads against Zod schemas.
  - `services/` — shared helper logic.
    - `account.service.js` looks up an account and delegates to the account model for balance derivation.
    - `email.service.js` sends notification emails for registration and transactions.
  - `config/` — application configuration.
    - `db.config.js` connects to MongoDB using `MONGO_URI`.
    - `constants.js` defines transaction statuses like `PENDING`, `COMPLETED`, `FAILED`, and `REVERSED`.
  - `app.js` configures Express, security middleware, route wiring, and error handling.

This is layered in a roughly MVC-inspired way: routes receive requests, middleware handles auth/validation, controllers coordinate the workflow, and models encapsulate data schema and aggregation logic. Transaction logic intentionally lives in controllers rather than an extra service layer, which is a tradeoff that keeps the path from route to database direct and easier to follow for this backend.

## 3. Every npm Package — What It's For

- `bcrypt` and `bcryptjs` — password hashing library; the project currently uses `bcryptjs` in `user.model.js` for `comparePassword`, and both packages are installed though only `bcryptjs` is actively referenced.
- `cookie-parser` — parses cookies so auth middleware can read the JWT from an HTTP-only cookie.
- `dotenv` — loads environment variables from `.env` for database connection and JWT secret.
- `express` — HTTP server framework used to build all API routes.
- `express-async-errors` — enables Express to catch async errors from controller functions automatically.
- `express-rate-limit` — rate limits auth routes to reduce brute-force or abuse attempts.
- `helmet` — sets secure HTTP headers globally on the Express app.
- `jsonwebtoken` — signs and verifies JWTs for authentication.
- `mongoose` — MongoDB ODM used for schema definition, validation, and transaction sessions.
- `nodemailer` — sends registration and transaction notification emails.
- `nodemon` — development utility for automatic server restarts.
- `zod` — validates request payloads before controllers run.

## 4. Design Decisions Explained

### Why MongoDB for a ledger system?
MongoDB is used here because the project already stores domain entities as documents and requires flexible schema handling. The design offsets MongoDB’s lack of built-in relational integrity by using multi-document transactions for transfers. In this app, MongoDB is chosen for developer speed and document modeling, but the code relies on transactional safety and explicit concurrency control to avoid the weaknesses that would make a naive balance field unsafe.

### Why separate immutable ledger entries?
Ledger entries are stored as separate documents, and the account balance is derived from them via aggregation. This is deliberate: the balance is a derived value, not the primary source of truth. Immutable debit/credit history makes it possible to audit every movement, avoids stale cached balances, and prevents hidden inconsistencies that can occur when a mutable balance field is updated directly.

### Why return JWT in both cookie and response body?
The backend sets the JWT cookie for browser-based clients that rely on cookies while also returning the token in JSON for API/mobile clients that prefer `Authorization: Bearer` headers. This dual approach improves compatibility without requiring separate auth models.

## 5. Data Models — Full Detail

### `user.model.js`
- `email`: required, unique, lowercase, trimmed, validated by regex.
- `name`: required display name.
- `password`: required, trimmed, minimum 8 characters, stored hashed.
- `systemUser`: boolean flag used to identify privileged accounts for initial-funds transactions; immutable and not returned by default.
- Passwords are hashed in a pre-save hook; `comparePassword` compares plaintext to the stored hash.

### `account.model.js`
- `user`: references the owning user and is required.
- `lockVersion`: numeric optimistic-locking field starting at `0` to force write conflicts during concurrent transfers.
- `status`: can be `ACTIVE`, `FROZEN`, or `CLOSED`; defaults to `ACTIVE`.
- `currency`: required currency code, defaults to `INR`.
- `getBalance(options = {})`: derives balance via ledger aggregation and accepts an optional transaction `session` to ensure the read is part of the same transaction.

### `ledger.model.js`
- `account`: account reference for the ledger entry.
- `amount`: positive value being debited or credited.
- `transaction`: reference to the parent transaction.
- `type`: either `DEBIT` or `CREDIT`.
- The ledger schema likely includes immutability hooks (per user request) so entries cannot be modified after creation, although the exact hook implementation is not shown in the code excerpt.

### `transaction.model.js`
- `fromAccount`: reference to the sending account.
- `toAccount`: reference to the receiving account.
- `amount`: positive transfer amount.
- `status`: transfer state such as `PENDING`, `COMPLETED`, `FAILED`, or `REVERSED`.
- `idempotencyKey`: unique string used to detect and prevent duplicate transaction processing.
- This model tracks transfer metadata separately from ledger entries.

### `blackList.model.js`
- `token`: stores blacklisted JWTs created on logout.
- This allows stateless JWTs to be invalidated until they expire.

## 6. Every API Endpoint — Deep Explanation

### `POST /api/auth/register`
- Validates `email`, `password`, and `name` with Zod.
- Checks for existing user with the same email.
- Creates a new user with a hashed password.
- Signs a JWT using `JWT_SECRET` and sets it in an HTTP-only cookie.
- Returns user data and token in the response body.
- Triggers a registration email via `emailService`, but does not wait for it.
- Errors:
  - `422` if the email already exists.
  - `400` if validation fails.
  - `500` for unexpected server/database errors.

### `POST /api/auth/login`
- Validates credentials with Zod.
- Finds the user and includes the password hash.
- Verifies the password with `comparePassword`.
- Signs a JWT and returns it in both cookie and body.
- Errors:
  - `401` if credentials are invalid.

### `POST /api/auth/logout`
- Reads the JWT from the cookie or Authorization header.
- If present, stores it in `tokenBlackListModel`.
- Clears the cookie and returns success.
- This is the project’s invalidation strategy for stateless JWTs.

### `POST /api/accounts`
- Requires auth via `authMiddleware`.
- Creates a new account document associated with the logged-in user.
- Returns the created account.

### `GET /api/accounts`
- Requires auth.
- Returns all accounts belonging to the authenticated user.

### `GET /api/accounts/balance/:accountId`
- Requires auth.
- Uses `getAccountBalance()` service to verify ownership and derive balance.
- Returns the account ID and balance.
- Returns `404` if the account is not found or not owned by the user.

### `POST /api/transactions`
- Requires auth.
- Validates transfer payload with Zod.
- Retrieves both source and destination accounts.
- Verifies ownership of the source account and that both accounts are `ACTIVE`.
- Checks for an existing transaction with the same `idempotencyKey`:
  - returns completed or pending status responses, or asks to retry on failed/reversed.
- Starts a MongoDB transaction with `readConcern: snapshot`.
- In transaction:
  - increments the `fromAccount` `lockVersion` to create a write conflict if another transfer touches the same account concurrently.
  - reads the source account’s balance via ledger aggregation inside the same transaction session.
  - compares balance against requested amount.
  - creates a `PENDING` transaction record.
  - creates a `DEBIT` ledger entry for the sender.
  - optionally delays execution based on `TRANSACTION_DELAY_MS`.
  - creates a `CREDIT` ledger entry for the recipient.
  - marks the transaction `COMPLETED`.
- Commits the transaction and sends a notification email asynchronously.
- Errors:
  - `403` if the authenticated user does not own the from account.
  - `400` if either account is invalid, inactive, or balance is insufficient.
  - duplicate idempotency responses if the same key is reused.

### `POST /api/transactions/system/initial-funds`
- Requires system user auth via `authSystemUserMiddleware`.
- Validates payload with Zod.
- Finds the destination account and the requesting user’s system account.
- Uses a MongoDB transaction to create a transaction record and both `DEBIT` and `CREDIT` ledger entries.
- Marks the transaction `COMPLETED` before committing.
- Sends a transaction email asynchronously.
- Errors:
  - `400` if the destination account is invalid or the system user account does not exist.

## 7. The Transfer Flow — Full Walkthrough

`createTransaction` does the following:

1. Validate the incoming request body with Zod.
2. Lookup the sender account (`fromAccount`) and recipient account (`toAccount`).
3. Check that the request user owns the sender account.
4. Verify both accounts are `ACTIVE`.
5. Search for an existing transaction by `idempotencyKey` and return a safe response if one exists.
6. Start a MongoDB session and run the transfer inside `session.withTransaction()`.
7. Inside the transaction, increment `fromAccount.lockVersion` with `$inc: { lockVersion: 1 }`.
8. Calculate the sender’s current balance with `fromUserAccount.getBalance({ session })`, which aggregates ledger entries in the same transaction.
9. If the balance is insufficient, throw a `400` error and abort.
10. Create a `PENDING` transaction record.
11. Create a `DEBIT` ledger entry for the sender.
12. Optionally wait for `TRANSACTION_DELAY_MS` to simulate latency.
13. Create a `CREDIT` ledger entry for the receiver.
14. Update the transaction status to `COMPLETED`.
15. Commit the session, then send a notification email asynchronously.

Each step is deliberate: if the idempotency check is missing, retries could duplicate transfer records; if the transaction is missing, partial ledger writes could leave inconsistent state; if the optimistic lock is missing, concurrent transfers can read the same balance and double spend.

## 8. Race Condition / Concurrency Deep Dive

A race condition occurs when two transfers try to withdraw from the same account at the same time. Without protection, both could read the same balance and create overlapping debit ledger entries. In this implementation:

- `session.withTransaction()` uses MongoDB snapshot isolation, which gives each transaction a consistent view of the data at the start of the transaction.
- `lockVersion` is incremented on the `fromAccount` document before the balance read. That means two transactions touching the same account generate a write on the same document.
- If one transaction commits first, the second transaction’s update conflicts when it tries to increment `lockVersion`, causing a `TransientTransactionError`.
- The transaction is retried automatically in the controller, so the second attempt re-reads the current balance and avoids double spending.

Without `lockVersion`, snapshot isolation alone would not guarantee correctness because the transfer only creates new ledger documents and never modifies a shared account document in a conflict-detectable way. The optimistic lock creates a shared mutable point that MongoDB can use to detect concurrent writes.

## 9. Security Measures

- JWT auth is enforced in `auth.middleware.js`, validating both cookie and `Authorization` header tokens.
- Token blacklisting on logout is implemented in `blackList.model.js`, so logged-out JWTs are rejected even if they are still valid.
- Passwords are hashed with `bcryptjs` before being stored.
- Rate limiting is applied globally to `/api/auth` routes using `express-rate-limit`.
- `helmet` is enabled for secure HTTP headers.
- Zod schemas validate request payloads and prevent malformed inputs from reaching controllers.
- Authorization checks ensure only the owner of a `fromAccount` may initiate a debit.
- System-only operations require a token from a user with `systemUser: true`.

## 10. Known Limitations / What’s Not Implemented

- No automated test suite currently exists.
- There is no admin API for promoting a user to `systemUser` — it must be done directly in the database.
- There is no dedicated transaction reversal or refund process.
- There is no pagination for account listings or ledger history.
- No CI/CD pipeline, Dockerfile, or containerization is included.
- Email delivery failures are logged but not retried or surfaced to clients.

## 11. Common Interview Questions About This Project — With Answers

1. **Why MongoDB transactions instead of a balance field?**
   - The code stores balance as a derived value from ledger entries. MongoDB transactions are used so multi-document writes for a transfer remain atomic, while a mutable balance field would risk out-of-sync values.

2. **What is idempotency and why does it matter here?**
   - Idempotency prevents duplicate transfers when the client retries the same request. The code stores `idempotencyKey` on the transaction model and returns the existing transaction status instead of creating another transfer.

3. **Why is the ledger immutable?**
   - The ledger is intended as audit history. Immutable ledger entries mean the balance calculation remains traceable and cannot be altered after creation.

4. **How do you prevent double spend in concurrent transfers?**
   - The transfer flow uses snapshot transactions plus a `lockVersion` increment on the source account. That creates a conflict point so MongoDB can detect concurrent writes and retry the slower transaction.

5. **Why not just use pessimistic locking?**
   - MongoDB does not support row-level pessimistic locks in the same way as SQL. This code uses optimistic locking with `lockVersion` to get conflict detection while preserving transaction performance.

6. **What happens if the email service is down?**
   - Email sending is asynchronous and failures are logged. The API still returns success for the transaction, so email failure does not block transfer completion.

7. **Why does the JWT get returned in both cookie and JSON?**
   - This supports browser clients that rely on cookies and API/mobile clients that use `Authorization` headers.

8. **What does `authSystemUserMiddleware` do?**
   - It verifies the JWT, checks the token blacklist, and confirms that the authenticated user has `systemUser: true` before allowing system-only transfers.

9. **What would happen if the `lockVersion` update were removed?**
   - Concurrent transfers could both read the same balance and both proceed, causing double-spend because ledger creation alone does not induce a write conflict.

10. **How does `getAccountBalance` ensure the correct account is returned?**
    - The service queries the account by `_id` and optionally `userId`, then delegates to the model’s `getBalance()` aggregation. If the account is missing, it throws an `ACCOUNT_NOT_FOUND` error.
