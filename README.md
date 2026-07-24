# Backend Ledger System

This is a backend for a simple ledger app. It lets users sign up, log in, create accounts, and move money between accounts. Each debit and credit is saved in a ledger, so the money flow is easy to track.

Live API: https://backend-ledger-system.onrender.com/

Swagger docs: https://backend-ledger-system.onrender.com/api-docs

Postman collections:
- System User setup: https://documenter.getpostman.com/view/56055617/2sBY4QsevU
- User A: https://documenter.getpostman.com/view/56055617/2sBY4QsevV
- User B: https://documenter.getpostman.com/view/56055617/2sBY4QsevX

## What this project does

This project lets a user:
- register and log in
- create accounts
- send money from one account to another
- check account balance
- see transfer activity through the ledger

It is a small ledger-style backend. It is not a full banking app.

## Why this project exists

The main idea is to keep money movement clear and easy to follow. The app does not only store one balance value. It stores each money movement as a ledger entry.

## How the app works

A request comes in through Express. The route sends it to a controller. The controller uses a model or service to read or write data in MongoDB. The app also checks auth, request data, and token rules before it allows an action.

The balance for an account is not stored as one fixed field. It is calculated from the ledger each time.

## What the project returns

The API returns JSON responses for things like:
- login and registration result
- created accounts
- account balance
- transfer success or failure
- transaction status

The app also sends emails for registration and transfer events when the email setup is ready.

## Tech stack

### Backend
- Node.js
- Express
- JWT
- bcryptjs
- cookie-parser
- helmet
- express-rate-limit
- zod

### Database
- MongoDB
- Mongoose

### Tools
- Swagger UI
- Swagger JSDoc
- nodemailer
- dotenv
- nodemon
- Postman

## Basic architecture

The app is built in layers.

Client -> Express app -> Routes -> Controllers -> Services / Models -> MongoDB

Main layers:
- Routes define the API endpoints.
- Controllers handle the request and response.
- Middleware checks auth, validation, and token rules.
- Models define the data structure in MongoDB.
- Services hold shared logic like balance lookup and email sending.
- Config connects to the database and sets up Swagger.

## Main flow

1. A user signs up or logs in.
2. The server creates a JWT and sends it back.
3. The user creates one or more accounts.
4. The user sends money to another account.
5. The server checks the sender balance from the ledger.
6. The server writes debit and credit ledger entries.
7. The transaction is marked complete.
8. The user gets a response and an email notification.

## Transfer flow

This is the flow used for a money transfer:

1. The request comes in through the transfer route.
2. The server checks that the sender account belongs to the logged-in user.
3. It checks that both accounts exist.
4. It checks the idempotency key.
5. It checks that both accounts are active.
6. It starts a MongoDB session and runs the transfer inside a transaction.
7. It reads the sender balance from the ledger.
8. If the balance is not enough, the transfer stops.
9. If the balance is enough, it creates a transaction record.
10. It writes a debit ledger entry for the sender.
11. It waits a short time before the credit step.
12. It writes a credit ledger entry for the receiver.
13. It marks the transaction as complete.
14. It sends a success email.

## Database design

The project uses MongoDB with Mongoose models.

- User stores email, name, password, and the system-user flag.
- Account stores the user link, status, currency, and lock version.
- Transaction stores fromAccount, toAccount, amount, status, and idempotency key.
- Ledger stores debit and credit history for each account.
- Token blacklist stores logged-out tokens so they cannot be reused.

## Balance design

This is the main design choice in the project.

The account balance is calculated from ledger entries each time. The app adds all credit rows and subtracts all debit rows for that account.

## API endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout

### Accounts
- POST /api/accounts
- GET /api/accounts
- GET /api/accounts/balance/:accountId

### Transactions
- POST /api/transactions
- POST /api/transactions/system/initial-funds

### Docs
- GET /
- GET /api-docs

## Extra details from the code

A few things are worth noting:
- Swagger is served at /api-docs, and the root route redirects there.
- Auth tokens can come from a cookie named token or from the Authorization header.
- Logout blacklists the current token and clears the cookie.
- Auth routes are rate limited to 10 requests in 15 minutes.
- Ledger entries are immutable after they are created.
- Accounts can be ACTIVE, FROZEN, or CLOSED, and the default currency is INR.
- Transfers use MongoDB transactions so debit and credit steps are handled together.
- Transfer requests use an idempotency key to avoid repeated work.

## How to run locally

1. Install dependencies.
   npm install

2. Create a .env file with these values:
   - PORT=8080
   - MONGO_URI=your MongoDB connection string
   - JWT_SECRET=your secret key
   - CLIENT_ID=your Gmail OAuth client ID
   - CLIENT_SECRET=your Gmail OAuth client secret
   - REFRESH_TOKEN=your Gmail OAuth refresh token
   - EMAIL_USER=your Gmail address
   - NODE_ENV=development (optional)

3. Start the server.
   - npm run dev
   - or npm start

The app uses port 8080 by default if PORT is not set.

## Folder structure and file details

- server.js
  Starts the server and connects the app to MongoDB.

- src/app.js
  Creates the Express app, adds middleware, mounts routes, and sets up Swagger.

- src/config/constants.js
  Holds shared status values like PENDING, COMPLETED, FAILED, and REVERSED.

- src/config/db.config.js
  Connects the backend to MongoDB.

- src/config/swagger.config.js
  Sets up the Swagger documentation.

- src/controllers/auth.controller.js
  Handles user registration, login, and logout.

- src/controllers/account.controller.js
  Handles account creation and balance requests.

- src/controllers/transaction.controller.js
  Handles money transfers and initial funds transfers.

- src/middleware/auth.middleware.js
  Checks JWT tokens and blocks blacklisted tokens. It also checks if the user is a system user.

- src/middleware/validate.middleware.js
  Validates request bodies using Zod.

- src/models/user.model.js
  Stores user data and hashes passwords before saving.

- src/models/account.model.js
  Stores account data and contains the logic to calculate account balance from the ledger.

- src/models/ledger.model.js
  Stores debit and credit history. These entries are made immutable.

- src/models/transaction.model.js
  Stores transfer records and the idempotency key.

- src/models/blackList.model.js
  Stores tokens that were logged out.

- src/routes/auth.routes.js
  Defines login, register, and logout endpoints.

- src/routes/account.routes.js
  Defines account creation and account balance endpoints.

- src/routes/transaction.routes.js
  Defines transfer endpoints.

- src/services/account.service.js
  Shares the logic for getting account balance.

- src/services/email.service.js
  Sends emails for registration and transfer events.

## How to test the API

You can test the API with Swagger or Postman.

### 1. Register a user

POST /api/auth/register

Body:
```json
{
  "email": "user@example.com",
  "password": "12345678",
  "name": "User One"
}
```

### 2. Login

POST /api/auth/login

Body:
```json
{
  "email": "user@example.com",
  "password": "12345678"
}
```

### 3. Create an account

POST /api/accounts

Headers:
- Authorization: Bearer <token>

### 4. Create an initial funds transfer

POST /api/transactions/system/initial-funds

Headers:
- Authorization: Bearer <token>

Body:
```json
{
  "toAccount": "<account_id>",
  "amount": 500,
  "idempotencyKey": "initial-funds-001"
}
```

### 5. Send money to another account

POST /api/transactions

Headers:
- Authorization: Bearer <token>

Body:
```json
{
  "fromAccount": "<sender_account_id>",
  "toAccount": "<receiver_account_id>",
  "amount": 100,
  "idempotencyKey": "transfer-001"
}
```

### 6. Check balance

GET /api/accounts/balance/:accountId

Headers:
- Authorization: Bearer <token>

## Testing

There are no automated tests in the repository right now.

You can test the app manually with:
- Swagger at /api-docs
- Postman using the routes above
- a local MongoDB instance and the .env values shown above

## Known limitations

- This is a backend ledger service, not a full banking dashboard.
- The balance is calculated from the ledger, which is the main design choice.
- The app uses MongoDB transactions for transfer safety.
- There is no full transaction history page or ledger history page yet.
- The email service depends on Gmail OAuth values in the environment.

## Future improvements

Possible next steps:
- add transaction history endpoints
- add ledger history endpoints
- add more test coverage
- add a frontend dashboard
- add a better refund or reversal flow

## License

This project is licensed under ISC.

## Contact

Author: Raghuveer Kumawat