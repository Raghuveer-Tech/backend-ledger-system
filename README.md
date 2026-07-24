# 🏦 Backend Ledger System

A **production-grade Node.js + Express + MongoDB** backend implementing a double-entry accounting system for financial transactions. This is NOT a simple CRUD app—it's a robust ledger system with:

- ✅ **Double-Entry Accounting**: Every transfer creates immutable DEBIT and CREDIT ledger entries
- ✅ **Concurrent Safety**: MongoDB snapshot isolation prevents race conditions and double-spend attacks
- ✅ **Idempotency**: Built-in protection against duplicate transaction processing
- ✅ **Audit Trail**: Immutable ledger history for full transaction traceability
- ✅ **Production Security**: JWT auth, rate limiting, input validation, security headers
- ✅ **Professional Documentation**: Swagger UI + Public Postman collections

### 🔗 Live Links
- **🌐 Production API**: https://backend-ledger-system.onrender.com/
- **📖 Production Swagger**: https://backend-ledger-system.onrender.com/api-docs
- **💻 Local Development**: `http://localhost:3000/api-docs`

### 📚 Additional Resources
- **GitHub Repository**: [backend-ledger](https://github.com/yourusername/backend-ledger)
- **Postman Collections** (Public, Ready to Test): 
  - [System User](https://documenter.getpostman.com/view/56055617/2sBY4QsevU)
  - [User A](https://documenter.getpostman.com/view/56055617/2sBY4QsevV)
  - [User B](https://documenter.getpostman.com/view/56055617/2sBY4QsevX)

## 🚀 Quick Start

### Local Development
```bash
# 1. Clone & install
git clone <repo>
cd backend-ledger
npm install

# 2. Configure .env
# Create .env with MONGO_URI, JWT_SECRET, EMAIL credentials, PORT=3000

# 3. Start server
npm run dev

# 4. Open in browser
# http://localhost:3000/ → Automatically redirects to Swagger UI
# http://localhost:3000/api-docs → Interactive API documentation
```

### Production (Live)
```
🌐 Visit: https://backend-ledger-system.onrender.com/
   ↓ (auto-redirects to)
📖 Swagger UI: https://backend-ledger-system.onrender.com/api-docs
```

**Public Collections Ready:**
- [System User Workflows](https://documenter.getpostman.com/view/56055617/2sBY4QsevU)
- [User A Testing](https://documenter.getpostman.com/view/56055617/2sBY4QsevV)
- [User B Testing](https://documenter.getpostman.com/view/56055617/2sBY4QsevX)

---

## 🎯 Why This Project Matters

**For Hiring Managers / Technical Interviews:**
- This is **NOT a standard CRUD app** — it's an advanced financial systems project
- Demonstrates understanding of:
  - **Distributed systems**: Race condition prevention, snapshot isolation, MVCC
  - **Financial databases**: Double-entry accounting, immutable audit trails
  - **Production-grade code**: Error handling, validation, security, monitoring readiness
  - **API design**: JWT auth, idempotency, scalable transaction processing
- **Real-world applicability**: These patterns are used in payment processors, banking systems, and fintech applications
- **Well-documented**: Swagger UI + Public Postman collections = Easy to understand & test
- **Ready for production**: All 5 critical fixes implemented for financial transaction safety

**Interview Talking Points:**
- *"How do you prevent double-spend in concurrent transactions?"* → Snapshot isolation + lockVersion
- *"Design a ledger system that handles failures gracefully"* → Double-entry + idempotency keys
- *"How do you ensure data consistency?"* → MongoDB transactions + immutable entries
- *"Non-functional requirements for payment processing?"* → Rate limiting, encryption, audit trail

---

## Tech Stack

- Node.js v18+
- Express v4.18
- MongoDB v5.0+
- Mongoose v9.8
- JSON Web Tokens (`jsonwebtoken@^9.0.3`)
- Zod (`zod@^3.23.2`) — request validation
- Nodemailer (`nodemailer@^9.0.3`) — email notifications
- bcryptjs (`bcryptjs@^3.0.3`) — password hashing
- Helmet (`helmet@^7.0.0`) — security headers
- express-rate-limit (`express-rate-limit@^6.10.0`) — rate limiting
- express-async-errors (`express-async-errors@^3.1.1`) — global error handler
- swagger-jsdoc + swagger-ui-express — API documentation
- cookie-parser (`cookie-parser@^1.4.7`)
- dotenv (`dotenv@^17.4.2`)

## 📚 Complete API Documentation

### 🌐 Interactive Swagger UI

| Environment | URL |
|---|---|
| **Production** (Live) | https://backend-ledger-system.onrender.com/api-docs |
| **Local Development** | http://localhost:3000/api-docs |
| **Home Route** (auto-redirects) | http://localhost:3000/ |

### Postman Collections (Public)

All collections are **public** and fully functional with request examples:

| Collection | Purpose | Link |
|---|---|---|
| **System User** | Initialize system, create accounts, provide initial funds | [View](https://documenter.getpostman.com/view/56055617/2sBY4QsevU) |
| **User A** | Register, login, create account, check balance, transfer funds | [View](https://documenter.getpostman.com/view/56055617/2sBY4QsevV) |
| **User B** | Test inter-user transfers, concurrent transactions, edge cases | [View](https://documenter.getpostman.com/view/56055617/2sBY4QsevX) |

**How to Use Postman Collections:**
1. Click the "View" link above
2. Click "**Run in Postman**" button (top right)
3. Set environment variable: 
   - **Local**: `base_url = http://localhost:3000`
   - **Production**: `base_url = https://backend-ledger-system.onrender.com`
4. Run requests in sequence (auth flow → accounts → transactions)
5. View live responses and examples


## �📊 Database Schema & Data Models

### User Model
```javascript
{
  _id: ObjectId,
  email: String (unique),
  password: String (hashed with bcrypt),
  name: String,
  systemUser: Boolean (false by default, only for system account),
  createdAt: Date,
  updatedAt: Date
}
```

### Account Model
```javascript
{
  _id: ObjectId,
  user: ObjectId (ref: User),           // Account owner
  status: String (ACTIVE|FROZEN|CLOSED), // Account status
  currency: String (default: INR),       // Currency code
  createdAt: Date,
  updatedAt: Date,
  
  // Methods:
  getBalance(options) // Aggregates ledger entries to calculate balance
}
```

### Ledger Model (Immutable - Core of Double-Entry System)
```javascript
{
  _id: ObjectId,
  account: ObjectId (ref: Account),     // Which account this entry belongs to
  amount: Number,                        // Amount of transaction
  transaction: ObjectId (ref: Transaction),
  type: String (DEBIT|CREDIT),           // Entry type
  immutable: true                        // Cannot be modified/deleted after creation
}
```

### Transaction Model
```javascript
{
  _id: ObjectId,
  fromAccount: ObjectId (ref: Account),
  toAccount: ObjectId (ref: Account),
  amount: Number,
  status: String (PENDING|COMPLETED|FAILED|REVERSED),
  idempotencyKey: String (unique),       // Prevents duplicate transfers
  createdAt: Date,
  updatedAt: Date
}
```

## 💡 Transaction & Ledger Flow Example

### Step-by-Step: Transfer ₹100 from Account A to Account B

**Request:**
```json
POST /api/transactions
{
  "fromAccount": "6789abc...",
  "toAccount": "1234def...",
  "amount": 100,
  "idempotencyKey": "txn-user-2026-07-24-001"
}
```

**Database Changes:**

**1. Transaction Created (status: PENDING)**
```javascript
{
  _id: ObjectId("5555abc..."),
  fromAccount: ObjectId("6789abc..."),
  toAccount: ObjectId("1234def..."),
  amount: 100,
  status: "PENDING"
}
```

**2. DEBIT Ledger Entry (Account A loses ₹100)**
```javascript
{
  _id: ObjectId("7777aaa..."),
  account: ObjectId("6789abc..."),      // Account A
  amount: 100,
  transaction: ObjectId("5555abc..."),
  type: "DEBIT"
}
```

**3. CREDIT Ledger Entry (Account B gains ₹100)**
```javascript
{
  _id: ObjectId("8888bbb..."),
  account: ObjectId("1234def..."),      // Account B
  amount: 100,
  transaction: ObjectId("5555abc..."),
  type: "CREDIT"
}
```

**4. Transaction Marked COMPLETED**
```javascript
{
  _id: ObjectId("5555abc..."),
  status: "COMPLETED"
}
```

### Balance Calculation (Using MongoDB Aggregation)

**Account A Balance:**
```
All DEBIT entries: 100 (from above transfer)
All CREDIT entries: 250 (from other deposits)
Balance = Credit - Debit = 250 - 100 = 150
```

**Account B Balance:**
```
All DEBIT entries: 50 (from other transfers)
All CREDIT entries: 100 + 200 = 300 (including this transfer)
Balance = Credit - Debit = 300 - 50 = 250
```

**API Response:**
```json
{
  "message": "Transaction completed successfully",
  "transaction": {
    "_id": "5555abc...",
    "fromAccount": "6789abc...",
    "toAccount": "1234def...",
    "amount": 100,
    "status": "COMPLETED",
    "idempotencyKey": "txn-user-2026-07-24-001",
    "createdAt": "2026-07-24T10:30:00Z",
    "updatedAt": "2026-07-24T10:30:02Z"
  }
}
```

### Why Double-Entry?

```
Traditional approach (Wrong):
  Transfer ₹100 → Account A: balance -= 100, Account B: balance += 100
  Problem: If process crashes between updates, ledger is inconsistent

Double-Entry approach (Correct):
  Transfer ₹100 → Create DEBIT ledger entry (Account A)
                → Create CREDIT ledger entry (Account B)
  Always: Sum(All DEBITS) = Sum(All CREDITS)
  Immutable history prevents tampering
```

## 🔒 Race Condition Prevention

**Without Snapshot Isolation (Vulnerable):**
```
Request 1: Transfer ₹100 (Account A balance: ₹100)
  → Read balance: ₹100 ✓
  
Request 2: Transfer ₹100 (same account, concurrent)
  → Read balance: ₹100 ✓ (reads same state)
  
Request 1: Create entries, deduct ₹100 → Balance now: ₹0
Request 2: Create entries, deduct ₹100 → Balance now: -₹100 ✗ (Double-spend!)
```

**With Snapshot Isolation (Secure):**
```
Request 1: Start transaction (snapshot)
Request 2: Start transaction (snapshot at t+10ms)
  → Both read: ₹100 ✓

Request 1: Commits (modifies ledger) at t=50ms
Request 2: Tries to commit
  → WriteConflict detected!
  → Retry with new snapshot
  → Read balance: ₹0
  → Check: 0 < 100 ✗
  → Reject: Insufficient balance
  
Result: Safe! No double-spend.
```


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

## ⚙️ Production Fixes Implemented

This project includes **5 critical production-grade improvements** for financial systems:

### 1. 🔐 Race Condition Prevention (Snapshot Isolation)
**Problem**: Concurrent transfers from same account could cause double-spend.  
**Solution**: 
- MongoDB snapshot transactions with `readConcern: "snapshot"` and `writeConcern: "majority"`
- `executeTransactionWithRetry()` wrapper with auto-retry on transient errors (max 3 retries)
- Balance reads within transaction context via session parameter
- **Result**: Concurrent requests safely detected and retried; no data corruption

### 2. 🛡️ Global Error Handling
**Problem**: Unhandled async errors could crash server; inconsistent error responses.  
**Solution**:
- `express-async-errors` middleware wraps all async handlers
- Centralized error middleware returns consistent JSON: `{ message, status }`
- **Result**: 100% exception safety; no silent crashes

### 3. ⚡ Non-Blocking Email (Fire-and-Forget)
**Problem**: Email send failures blocked transaction API response.  
**Solution**:
- Changed `await emailService.send()` to `.catch(err => console.error())`
- Email failures logged but never block API responses
- **Result**: API latency unaffected by email service failures

### 4. ✅ Input Validation (Zod Schemas)
**Problem**: Manual validation scattered across controllers; vulnerable to injection.  
**Solution**:
- Centralized Zod schemas: `registerSchema`, `loginSchema`, `createTransactionSchema`
- Reusable `validate(schema)` middleware factory
- Applied to all protected endpoints
- **Result**: Single source of truth; consistent 400 errors on invalid input

### 5. 🔒 Security Middleware
**Problem**: No protection against common attacks (XSS, CSRF, brute-force).  
**Solution**:
- `helmet()` globally for security headers (XSS, clickjacking, etc.)
- `express-rate-limit` on auth routes: max 5 requests per 15 minutes per IP
- **Result**: Production-grade security posture

---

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

## 📖 Documentation & Resources

### 🔗 Live Links
- **🌐 Production API**: https://backend-ledger-system.onrender.com/
- **📖 Production Swagger**: https://backend-ledger-system.onrender.com/api-docs
- **💻 Local Development**: `http://localhost:3000/api-docs`

### 📚 Additional Resources
- **GitHub Repository**: [backend-ledger](https://github.com/yourusername/backend-ledger)
- **Postman Collections** (Public, Ready to Test): 
  - [System User](https://documenter.getpostman.com/view/56055617/2sBY4QsevU)
  - [User A](https://documenter.getpostman.com/view/56055617/2sBY4QsevV)
  - [User B](https://documenter.getpostman.com/view/56055617/2sBY4QsevX)

## Engineering Highlights

- **Double-Entry Bookkeeping**: Each transfer writes separate DEBIT and CREDIT ledger entries for audit trail
- **Idempotency Keys**: Prevents duplicate processing when clients retry; safe for financial systems
- **Immutable History**: Ledger entries cannot be modified/deleted after creation (enforced at schema level)
- **Snapshot Isolation**: MVCC-style transactions prevent race conditions without blocking reads
- **Optimistic Locking**: `lockVersion` on accounts detects concurrent conflicts before commit
- **Fire-and-Forget Emails**: Non-critical side effects don't block API responses
- **Production Security**: Rate limiting, helmet headers, JWT with HttpOnly cookies, bcrypt hashing

## Known Limitations & Future Enhancements

- ❌ No automated test suite (unit/integration tests)
- ❌ No admin API to promote users to system user (manual DB update required)
- ❌ No transaction reversal or refund flow
- ❌ No pagination for account/ledger results
- ❌ No CI/CD or containerization (Docker)
- ❌ No monitoring/logging infrastructure (APM)

**These are intentional for a focused project scope and could be added as needed.**