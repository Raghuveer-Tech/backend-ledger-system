# Project details

## Project goal

This project solves a simple problem: money movement needs to be clear, traceable, and safe. It is built for users who need a basic account-to-account transfer flow with a record of every debit and credit.

It is meant for a small backend system, not for a full banking product.

## Why this tech stack

- Node.js and Express were used because this is a simple API backend and they are easy to set up.
- Mongoose was used because the app stores data in MongoDB and needs a clear schema layer.
- JWT was used for user authentication.
- bcryptjs was used to hash passwords.
- Swagger was used so the API can be documented and tested easily.
- nodemailer was used for email alerts.
- dotenv was used to keep environment values out of the code.

## System design

The app follows a simple layered design.

- Routes receive API requests.
- Controllers handle the request and response.
- Middleware checks auth, validation, and rate limits.
- Models define the MongoDB data structures.
- Services hold shared logic like balance lookup and email sending.
- MongoDB stores the actual data.

### Data flow

1. A user signs up or logs in.
2. The app creates a JWT and stores it in a cookie or header.
3. The user creates an account.
4. The user sends money to another account.
5. The system checks the sender balance from the ledger.
6. The transfer writes debit and credit ledger entries.
7. The transaction is marked complete or failed.

## Architecture diagram

A simple view of the project looks like this:

```text
Client / Postman / Swagger
        |
        v
Express App
        |
        +--> Routes
        |       - auth routes
        |       - account routes
        |       - transaction routes
        |
        +--> Middleware
        |       - auth check
        |       - validation
        |       - rate limiting
        |
        +--> Controllers
        |       - auth controller
        |       - account controller
        |       - transaction controller
        |
        +--> Services
        |       - balance logic
        |       - email sending
        |
        +--> Models
                - user
                - account
                - transaction
                - ledger
                - token blacklist

MongoDB
```

## Why the balance is derived from the ledger

The balance is not stored as one fixed number on the account record. Instead, the code calculates the balance from the ledger entries for that account.

That matters because the ledger stores every movement as a debit or credit event. If the balance is calculated from those entries, the system can rebuild the current balance from the full history.

In this project, the account balance is computed by adding all credit entries and subtracting all debit entries for that account.

## How the system behaves in practice

When a user signs up, the app creates a user record and issues a JWT. That token is used for later requests. When a user creates an account, the app saves the account under that user. When a transfer is made, the app checks the sender account, the receiver account, the balance, and the idempotency key before it writes anything.

If the transfer fails, the app stops the transaction and sends a failure email. If it works, it writes the ledger entries and marks the transaction as complete.

## File-by-file overview

- LICENSE - project license information
- package.json - project metadata, scripts, and dependency list
- package-lock.json - lock file for installed packages
- server.js - starts the app and opens the MongoDB connection
- .env - local environment variables such as port, database URI, JWT secret, and email settings
- .gitignore - files ignored by Git
- src/app.js - creates the Express app, loads middleware, sets up Swagger, and mounts routes
- src/config/constants.js - shared status values for transactions
- src/config/db.config.js - connects the app to MongoDB
- src/config/swagger.config.js - Swagger setup and API docs metadata
- src/controllers/auth.controller.js - handles register, login, and logout
- src/controllers/account.controller.js - handles account creation and account balance requests
- src/controllers/transaction.controller.js - handles transfer requests and initial funds transfers
- src/middleware/auth.middleware.js - checks JWT tokens, blacklisted tokens, and system-user access
- src/middleware/validate.middleware.js - validates request bodies with Zod
- src/models/user.model.js - user account model with password hashing and email validation
- src/models/account.model.js - account model and balance calculation method
- src/models/ledger.model.js - ledger model with immutable entries
- src/models/transaction.model.js - transaction model with idempotency key support
- src/models/blackList.model.js - model for blacklisted JWT tokens
- src/routes/auth.routes.js - auth endpoints
- src/routes/account.routes.js - account endpoints
- src/routes/transaction.routes.js - transfer endpoints
- src/services/account.service.js - shared logic for getting an account balance
- src/services/email.service.js - sends registration and transaction emails

## Full transfer flow

When a user sends money, this is the flow in the code:

1. The request reaches the transfer controller.
2. The code checks that the sender account belongs to the logged-in user.
3. It checks that both accounts exist.
4. It checks the idempotency key.
5. It makes sure both accounts are active.
6. It starts a MongoDB session and runs the transfer inside a transaction.
7. It bumps the account lock version.
8. It reads the sender balance from the ledger.
9. If the balance is too low, the transfer stops with an error.
10. If the balance is enough, it creates a transaction record with status PENDING.
11. It writes a DEBIT ledger entry for the sender.
12. It waits for a short delay from the environment value TRANSACTION_DELAY_MS or 6000ms.
13. It writes a CREDIT ledger entry for the receiver.
14. It marks the transaction as COMPLETED.
15. It sends a success email.

If anything fails, the transaction is aborted and a failure email is sent.

## Why there is a delay

The transfer code waits for a short time before writing the credit ledger entry. The delay is controlled by the TRANSACTION_DELAY_MS environment variable, with a default of 6000 milliseconds.

This is not part of the business rule. It gives the transfer a short window to finish, which helps with repeated requests and concurrent work.

## How duplicate requests are handled

The transfer request body includes an idempotencyKey.

The code checks for an existing transaction with that key before starting a new transfer. If a transaction with the same key is already completed, the API returns a success response saying it was already processed. If it is still pending, it returns a message that the transfer is still processing. If it failed or was reversed, it asks the user to retry.

The transaction model also has a unique index on the idempotency key, so the database helps stop duplicate records.

## How simultaneous transfers are handled safely

The code uses MongoDB transactions for transfer operations. That means the debit and credit ledger entries are treated as one unit of work. If one transfer fails, the transaction is aborted and the ledger stays consistent.

The code also uses a session for the transfer and sets transaction options for snapshot reads and majority writes. The sender balance is read inside the transaction before the ledger entries are written.

The account model also has a lockVersion field, which is incremented during the transfer flow.

## Key design decisions and trade-offs

One major decision was to calculate the balance from the ledger instead of storing a balance field on the account. That makes the balance easier to rebuild from history, but it also means the app has to do a small amount of work every time it checks balance.

Another decision was to use MongoDB transactions for transfers. That keeps debit and credit steps consistent, but it adds some overhead to each transfer.

The project also uses an idempotency key. That helps prevent duplicate transfers, but it means the client must send a unique key for each transfer.

## Core logic explained

The main logic is in the transfer flow.

- The app checks that the sender owns the account.
- It checks that both accounts exist.
- It checks the idempotency key.
- It checks that both accounts are active.
- It reads the sender balance from the ledger.
- If the balance is enough, it writes a debit and a credit ledger entry.
- It marks the transaction complete.

The balance itself is computed by adding credits and subtracting debits for the account.

## Challenges faced and how they were solved

One challenge was making sure transfers stay safe when two requests happen close together. The solution was to use MongoDB transactions and a session for the transfer.

Another challenge was avoiding duplicate transfers. The solution was to use a unique idempotency key and check for an existing transaction with that key.

A third challenge was keeping the balance trustworthy. The solution was to base the balance on ledger history instead of a stored number.

## Performance considerations and optimizations

The app is small, so performance is not the main focus. Still, a few choices help:

- balance is calculated from aggregated ledger data
- transactions are kept inside one MongoDB session
- ledger entries are immutable, which keeps the history simple

There is no heavy caching or queue system in the current version.

## Security measures

The project uses a few basic security checks:

- JWT-based authentication
- Token blacklisting on logout
- Account ownership checks so a user cannot debit another user's account
- System-user middleware for the initial funds endpoint
- Helmet for HTTP header hardening
- Rate limiting on auth routes
- Password hashing with bcrypt before save
- Input validation with Zod
- Immutable ledger entries so the audit trail cannot be changed later

## Scalability notes

The current design is fine for a small service. It can grow if the app adds better indexing, stronger monitoring, and more careful handling of large transaction volume.

For a larger system, the next step would likely be to separate read and write concerns, add better queueing, and use more detailed monitoring.

## What I'd improve or do differently

If I were to improve this project, I would:

- add transaction history endpoints
- add ledger history endpoints
- add tests
- add a frontend dashboard
- improve error handling and logging
- add better refund and reversal support

## Measurable results

There are no benchmark numbers in the repository right now. The project is still a backend service with basic transfer flow and ledger tracking, not a benchmarked production system.

## Other details from the code

A few extra behaviors are worth noting:

- The app reads the auth token from either a cookie or the Authorization header.
- The root route redirects to the Swagger docs.
- Auth routes are limited to 10 requests in a 15-minute window.
- Accounts have status values of ACTIVE, FROZEN, and CLOSED, with INR as the default currency.
- The email service depends on Gmail OAuth settings in the environment.

## What is not finished yet

This project is still small and has a few gaps:

- There are no automated tests in the repository.
- There is no full transaction history endpoint for viewing past transfers.
- There is no ledger history endpoint for viewing each ledger entry directly.
- The initial funds flow is limited to the system-user route and is not a general deposit or withdrawal system.
- The email service can fail if the Gmail OAuth values are missing.
- The code does not include a full reversal or refund flow.

## Interview-style questions and answers

Q: How is an account balance calculated?
A: It is calculated from the ledger by adding credit entries and subtracting debit entries for that account.

Q: Why not just store a balance number on the account?
A: Because the ledger keeps the full history of every move. That makes the balance easier to rebuild and audit.

Q: How does the system avoid duplicate transfers?
A: Each transfer includes an idempotency key. The code checks for an existing transaction with that key before creating a new one.

Q: How does the system handle two transfers at the same time?
A: It uses MongoDB transactions and a session so the debit and credit steps are handled as one atomic operation.

Q: How is a user authenticated?
A: The app issues a JWT and uses it from a cookie or Authorization header. Logout blacklists the token.

Q: What happens if a transfer fails?
A: The MongoDB transaction is aborted and the app sends a failure email to the user.