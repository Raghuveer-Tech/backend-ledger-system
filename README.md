# Backend Ledger System

A simple and practical backend project for managing user accounts, processing money transfers, and keeping a clear record of every debit and credit using Node.js, Express, MongoDB, and JWT authentication.

Live API: https://backend-ledger-system.onrender.com/
Swagger Docs: https://backend-ledger-system.onrender.com/api-docs

Postman Collections:
- System User Setup: https://documenter.getpostman.com/view/56055617/2sBY4QsevU
- User A: https://documenter.getpostman.com/view/56055617/2sBY4QsevV
- User B: https://documenter.getpostman.com/view/56055617/2sBY4QsevX

---

## 1. Project Overview

This project is a backend ledger system that shows how money movement can be handled in a clear and safe way. It allows users to register, log in, create accounts, transfer money, and check balances based on the recorded ledger history.

Unlike a simple system that just stores one balance number, this project saves each debit and credit as a ledger entry, so the full transaction history is visible and easier to understand.

---

## 2. Problem Statement

Many simple systems only store one balance value and do not show how that balance changed over time. This project solves that by keeping a full record of every debit and credit, so the current balance can be built from the history.

---

## 3. Core Features

### User Management
- Secure user registration and login
- JWT-based authentication
- Logout with token invalidation
- Support for both cookie-based and header-based auth

### Account Management
- Create accounts linked to a specific user
- Fetch all accounts belonging to a user
- Retrieve balances dynamically from ledger records

### Transaction Management
- Transfer funds between active accounts
- Prevent duplicate transfers with idempotency keys
- Support initial fund injection for system-level operations
- Ensure atomic debit/credit processing with MongoDB transactions

### Security & Reliability
- Password hashing using bcryptjs
- Request validation using Zod
- HTTP security hardening with Helmet
- Rate limiting on auth endpoints
- Token blacklist handling on logout

### Auditability
- Every transaction generates ledger records
- Balance is derived from historical ledger entries
- Financial activity can be traced end-to-end

---

## 4. Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- cookie-parser
- helmet
- express-rate-limit
- zod
- swagger-jsdoc
- swagger-ui-express
- nodemailer
- dotenv
- nodemon

### Deployment / API Access
- Render
- Swagger UI
- Postman

---

## 5. Architecture Overview

The project follows a layered backend architecture:

```text
Client / Postman / Swagger UI
        │
        ▼
Express App
        │
        ├── Routes
        │     ├── Auth Routes
        │     ├── Account Routes
        │     └── Transaction Routes
        │
        ├── Middleware
        │     ├── Authentication
        │     ├── Validation
        │     └── Rate Limiting
        │
        ├── Controllers
        │     ├── Auth Controller
        │     ├── Account Controller
        │     └── Transaction Controller
        │
        ├── Services
        │     ├── Account Balance Service
        │     └── Email Service
        │
        └── Models
              ├── User
              ├── Account
              ├── Transaction
              ├── Ledger
              └── Blacklisted Token

MongoDB Atlas / Local MongoDB
```

---

## 6. System Design

### Request Flow

1. A client sends a request to an Express route.
2. Middleware validates the request and checks authentication.
3. The controller handles business logic.
4. The service/model layer interacts with MongoDB.
5. The response is sent back as JSON.

### Transfer Flow

1. The user sends a transfer request.
2. The system validates the request and idempotency key.
3. It checks account ownership and account status.
4. It starts a MongoDB session and transaction.
5. It computes the sender balance from ledger records.
6. If funds are sufficient, it creates a debit and credit ledger entry.
7. The transaction is marked complete.
8. An email notification is sent.

---

## 7. Database Design

The application uses MongoDB with Mongoose schemas.

### Collections / Models

#### User
Stores user identity and credentials.
- email
- name
- password
- timestamps

#### Account
Represents a financial account linked to a user.
- user
- status
- currency
- lockVersion
- timestamps

#### Transaction
Stores transfer events and guarantees idempotency.
- fromAccount
- toAccount
- amount
- status
- idempotencyKey
- timestamps

#### Ledger
Stores immutable financial history for each account.
- account
- transaction
- type (DEBIT/CREDIT)
- amount
- timestamps

#### Blacklist Token
Stores tokens that were invalidated on logout.
- token

---

## 8. Balance Design

A key part of this project is that the balance is not stored as one fixed value on the account.

Instead, the current balance is calculated from the ledger:

- all credit entries are added
- all debit entries are subtracted

This design helps keep the full transaction history and makes the balance easier to understand and verify.

---

## 9. API Endpoints

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Login and receive a JWT |
| POST | /api/auth/logout | Logout and invalidate token |

### Accounts
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/accounts | Create a new account |
| GET | /api/accounts | Get all accounts for the logged-in user |
| GET | /api/accounts/balance/:accountId | Get current balance for an account |

### Transactions
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/transactions | Transfer money between accounts |
| POST | /api/transactions/system/initial-funds | Add initial funds to an account |

### Docs
| Method | Endpoint | Description |
|---|---|---|
| GET | / | Redirects to Swagger UI |
| GET | /api-docs | Swagger API documentation |

---

## 10. Folder Structure

```text
backend---ledger/
├── server.js
├── package.json
├── README.md
├── PROJECT_DETAILS.md
├── src/
│   ├── app.js
│   ├── config/
│   │   ├── constants.js
│   │   ├── db.config.js
│   │   └── swagger.config.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── account.controller.js
│   │   └── transaction.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   └── validate.middleware.js
│   ├── models/
│   │   ├── account.model.js
│   │   ├── blackList.model.js
│   │   ├── ledger.model.js
│   │   ├── transaction.model.js
│   │   └── user.model.js
│   ├── routes/
│   │   ├── account.routes.js
│   │   ├── auth.routes.js
│   │   └── transaction.routes.js
│   └── services/
│       ├── account.service.js
│       └── email.service.js
```

---

## 11. How to Run Locally

### Prerequisites
- Node.js installed
- MongoDB running locally or a MongoDB Atlas URI

### Install dependencies
```bash
npm install
```

### Environment Variables
Create a .env file with values like:

```env
PORT=8080
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_ID=your_gmail_client_id
CLIENT_SECRET=your_gmail_client_secret
REFRESH_TOKEN=your_gmail_refresh_token
EMAIL_USER=your_email_address
NODE_ENV=development
```

### Start the server
```bash
npm run dev
```

Or:

```bash
npm start
```

---

## 12. Example API Flow

### Register a user
```json
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "12345678",
  "name": "User One"
}
```

### Login
```json
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "12345678"
}
```

### Create an account
```json
POST /api/accounts
Authorization: Bearer <token>
```

### Create initial funds
```json
POST /api/transactions/system/initial-funds
Authorization: Bearer <token>
{
  "toAccount": "<account_id>",
  "amount": 500,
  "idempotencyKey": "initial-funds-001"
}
```

### Transfer money
```json
POST /api/transactions
Authorization: Bearer <token>
{
  "fromAccount": "<sender_account_id>",
  "toAccount": "<receiver_account_id>",
  "amount": 100,
  "idempotencyKey": "transfer-001"
}
```

### Check balance
```http
GET /api/accounts/balance/:accountId
Authorization: Bearer <token>
```

---

## 13. Why This Project Stands Out

This project shows important backend skills, including:
- building APIs with Express and Node.js
- secure login and authentication flow
- MongoDB database design
- safe transaction handling for money movement
- ledger-based accounting
- handling duplicate requests with idempotency keys
- API documentation with Swagger
- clear separation of routes, controllers, services, and models

It is a practical example of a backend system built with real-world reliability in mind.

---

## 14. Current Limitations

The current version is a solid backend prototype, but it still has some gaps:
- no frontend dashboard yet
- no full transaction history page
- no full ledger history endpoint
- no automated test suite yet
- email features depend on proper environment setup

---

## 15. Future Improvements

Possible next steps:
- add transaction history APIs
- add ledger history APIs
- add unit and integration tests
- build a frontend dashboard
- support refunds and reversals
- improve logging and monitoring

---

## 16. License

This project is licensed under ISC.

---

## 17. Author

Raghuveer Kumawat