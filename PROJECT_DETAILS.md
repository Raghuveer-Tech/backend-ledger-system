# Project Details

## 1. Project Summary

This is a backend ledger system built with Node.js and Express. It shows how money transfer operations can be handled in a clear and safe way through accounts, transactions, and ledger entries.

The main idea is simple: instead of relying only on one stored balance value, the system records each debit and credit event in a ledger and builds the current balance from that history.

---

## 2. Business Problem

Many basic systems store only a current balance. That approach is simple, but it does not preserve a full audit trail of financial movement. This project addresses that by keeping a ledger of every transaction event.

This makes the system more useful for:
- traceability
- debugging
- audit-friendly design
- transfer integrity
- learning transaction processing patterns

---

## 3. Project Goal

The goal of the project is to build a backend service that can:
- create and authenticate users
- create user-linked accounts
- process debit and credit events
- maintain a ledger-based balance model
- protect money movement using transactions and idempotency

It is not a full banking application, but it demonstrates the core backend design behind such systems.

---

## 4. Why This Project Matters

This project is useful because it combines several backend concepts in one practical flow:
- authentication and authorization
- API routing and validation
- database modeling
- transaction handling
- ledger-based accounting
- duplicate request prevention
- email notifications

For recruiters, this shows that the developer understands both application logic and system reliability.

---

## 5. Core Functional Requirements

### Authentication
- user registration
- user login
- logout and token invalidation

### Account Management
- create account for a logged-in user
- list user accounts
- get account balance

### Money Movement
- transfer money from one account to another
- prevent duplicate transfers using idempotency keys
- support a system-user initial funds flow

### Records and History
- create transaction records
- create ledger entries for debit and credit
- calculate balance from ledger history

---

## 6. Non-Functional Requirements

The system also includes important backend concerns:
- secure authentication using JWT
- validation of request data
- rate limiting for auth endpoints
- protection against invalid tokens
- safe transaction handling for transfers
- documentation using Swagger

---

## 7. Architecture Style

The application follows a layered architecture:

- Routes: define the public API surface
- Controllers: handle incoming requests and responses
- Middleware: validates and protects requests
- Services: share reusable business logic
- Models: define MongoDB data structures
- Database: stores data persistently

This is a classic Express backend pattern that is easy to understand and extend.

---

## 8. System Design Overview

### High-Level Flow

1. User signs up or logs in.
2. The system issues a JWT token.
3. The user creates an account.
4. The user initiates a transfer.
5. The backend checks ownership, account state, and balance.
6. It performs the transfer inside a MongoDB transaction.
7. Debit and credit ledger entries are created.
8. The transaction is marked complete and an email is sent.

### Design Strength

The system is not just storing a balance. It is storing the complete history of money movement and reconstructing the current state from that history.

---

## 9. Architectural Diagram

```text
Client / Swagger / Postman
        │
        ▼
Express Application
        │
        ├── Auth Routes
        ├── Account Routes
        ├── Transaction Routes
        │
        ├── Auth Middleware
        ├── Validation Middleware
        └── Rate Limiting
        │
        ├── Auth Controller
        ├── Account Controller
        └── Transaction Controller
        │
        ├── Account Service
        └── Email Service
        │
        └── MongoDB Models
            ├── User
            ├── Account
            ├── Transaction
            ├── Ledger
            └── Blacklisted Token
```

---

## 10. Why the Ledger Design Was Chosen

The most important design decision in this project is ledger-based balance calculation.

Instead of storing a simple balance number directly on the account, the app calculates the current balance by summing ledger entries:
- credits increase the balance
- debits decrease the balance

This approach provides better transparency and makes the account state reconstructable from the full history of financial events.

---

## 11. Transfer Processing Logic

The transfer flow is the core of the application.

### Step-by-step flow

1. The request reaches the transaction controller.
2. The backend validates the request body.
3. It checks whether the sender account belongs to the authenticated user.
4. It verifies that both accounts exist and are active.
5. It checks the idempotency key to avoid duplicate transfers.
6. It starts a MongoDB session and transaction.
7. It increments the account lock version.
8. It calculates the sender balance from the ledger.
9. If the balance is sufficient, it proceeds.
10. It creates a transaction record with status PENDING.
11. It writes a DEBIT ledger entry for the sender.
12. It writes a CREDIT ledger entry for the receiver.
13. It marks the transaction as COMPLETED.
14. The success email is triggered.

If anything fails, the transaction is aborted and the ledger remains consistent.

---

## 12. Handling Duplicate Requests

The system uses an idempotency key for each transfer request.

This helps in cases where the same request is accidentally sent more than once. The API checks for an existing transaction with the same key and responds appropriately:
- completed request: returns success response
- pending request: says it is still processing
- failed request: asks the user to retry

This is an important production-style pattern for financial APIs.

---

## 13. Concurrency and Safety

The project uses MongoDB transactions to make transfers atomic.

That means:
- debit and credit steps are handled as one unit
- partial updates are avoided
- the ledger remains consistent even if something fails

The code also uses a MongoDB session and transaction options to make the operation safer under concurrent requests.

---

## 14. Security Design

The project implements several common security measures:
- JWT-based authentication
- password hashing before save
- token blacklisting on logout
- account ownership checks
- rate limiting on auth routes
- input validation with Zod
- security headers with Helmet

These choices make the backend safer and more realistic for interview and portfolio purposes.

---

## 15. Database Schema Summary

### User Model
Used for authentication and identity.
- email
- name
- password

### Account Model
Represents a financial account.
- user reference
- status
- currency
- lockVersion

### Transaction Model
Represents a transfer attempt.
- fromAccount
- toAccount
- amount
- status
- idempotencyKey

### Ledger Model
Represents each debit and credit event.
- account reference
- transaction reference
- type
- amount

### Blacklist Model
Stores invalidated tokens.
- token

---

## 16. File-by-File Explanation

- server.js: starts the application and connects to MongoDB
- src/app.js: creates the Express app, mounts routes, and enables Swagger
- src/config/constants.js: stores shared enums and status values
- src/config/db.config.js: handles MongoDB connection setup
- src/config/swagger.config.js: configures Swagger documentation
- src/controllers/auth.controller.js: handles register, login, and logout logic
- src/controllers/account.controller.js: handles account creation and balance lookup
- src/controllers/transaction.controller.js: handles transfers and initial-funds flow
- src/middleware/auth.middleware.js: validates JWTs and checks token blacklist
- src/middleware/validate.middleware.js: validates incoming request data
- src/models/user.model.js: defines the user schema and password handling
- src/models/account.model.js: defines the account schema and balance logic
- src/models/ledger.model.js: defines immutable ledger entries
- src/models/transaction.model.js: defines transaction state and idempotency support
- src/models/blackList.model.js: stores blacklisted JWTs
- src/routes/auth.routes.js: defines authentication endpoints
- src/routes/account.routes.js: defines account endpoints
- src/routes/transaction.routes.js: defines transfer endpoints
- src/services/account.service.js: shared logic for balance calculation
- src/services/email.service.js: handles email notifications

---

## 17. Why the Balance Is Derived from the Ledger

The balance is computed using ledger history because that is the most reliable approach in this project.

Benefits:
- the system keeps a complete version of financial activity
- the balance can be rebuilt when needed
- the design supports audit and debugging
- it is a better representation of real ledger systems

This is one of the strongest design points of the project and should be highlighted during interviews.

---

## 18. Technical Highlights for Interview Discussion

### Question: How does the balance work?
Answer: It is calculated from ledger records by summing credit entries and subtracting debit entries.

### Question: How are duplicate transfers prevented?
Answer: Each transfer request includes an idempotency key, which is checked before new work is created.

### Question: How is transfer consistency maintained?
Answer: The code uses MongoDB transactions and sessions so debit and credit entries are processed atomically.

### Question: How is authentication implemented?
Answer: The application uses JWTs and token blacklisting for logout handling.

### Question: What makes this project interesting?
Answer: It combines API design, database modeling, financial business rules, and transaction safety in one backend service.

---

## 19. Current Scope and Limitations

This is a strong backend prototype, but it is still a small project with some limitations:
- no frontend UI yet
- no complete transaction history endpoint
- no ledger history listing endpoint
- no automated testing suite yet
- email setup depends on valid environment variables

---

## 20. Future Enhancements

Possible improvements for the next version:
- add transaction history APIs
- add full ledger history APIs
- add unit and integration tests
- add a frontend dashboard
- add refund or reversal support
- improve logging and monitoring

---

## 21. Final Assessment

This project is a practical backend application that demonstrates important real-world concepts such as secure authentication, financial transaction flow, MongoDB transaction safety, and ledger-based record keeping. It is a good example to show in interviews, portfolios, or technical evaluations.