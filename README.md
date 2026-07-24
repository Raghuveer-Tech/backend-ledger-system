# 🏦 Backend Ledger System

This is a **Node.js + Express + MongoDB** backend that moves money between accounts the way a real bank does. Instead of just changing a "balance" number, every transfer gets written down as two entries in a history log — one entry for the money leaving, one for the money arriving. This is called double-entry accounting.

- ✅ **Double-Entry Accounting** — every transfer writes one DEBIT (money out) and one CREDIT (money in), and neither can ever be changed later
- ✅ **Safe with Many Requests at Once** — special database transactions stop two transfers from taking the same money twice
- ✅ **Idempotency** — if the same request gets sent twice by accident, it only happens once
- ✅ **Audit Trail** — every entry stays in the database forever, so you can always check the full history
- ✅ **Security** — login with JWT, a limit on login attempts, checks on all incoming data, and safe HTTP headers
- ✅ **Docs** — Swagger page and public Postman collections to test the API

---

## 🔗 Live Links

| What | Link |
|---|---|
| Live API | https://backend-ledger-system.onrender.com/ |
| Live API docs | https://backend-ledger-system.onrender.com/api-docs |
| Local API docs | http://localhost:8080/api-docs |
| Code | https://github.com/Raghuveer-Tech/backend-ledger-system |

**Postman collections (public, ready to use):**
[System User](https://documenter.getpostman.com/view/56055617/2sBY4QsevU) · [User A](https://documenter.getpostman.com/view/56055617/2sBY4QsevV) · [User B](https://documenter.getpostman.com/view/56055617/2sBY4QsevX)

---

## 🚀 Quick Start

```bash
git clone https://github.com/Raghuveer-Tech/backend-ledger-system.git
cd backend-ledger-system
npm install
# now make a .env file — see the Setup section below
npm run dev
```

Open `http://localhost:8080/` in your browser. It will jump straight to the API docs page.

> If you don't set `PORT` in your `.env` file, the app uses **8080** by default.

---

## 🎯 Why This Project Is Worth Showing

This isn't just a basic app with a login form. It's built to solve real problems that banks and payment apps have to deal with.

**It shows I know how to:**
- Stop two requests from grabbing the same money at the same time
- Use double-entry accounting so the money trail is always honest and can be checked
- Handle errors in one clean place instead of everywhere
- Check every request before it touches the database
- Let a user log in with either a cookie (for websites) or a token (for apps)

---

## Tools Used (and What Each One Does)

| Tool | What it's for |
|---|---|
| `express` | Runs the web server and handles all the API routes |
| `mongoose` | Talks to MongoDB — defines the data shapes and handles transactions |
| `jsonwebtoken` | Creates and checks login tokens (JWT) |
| `bcryptjs` | Turns passwords into a hash so real passwords are never stored |
| `bcrypt` | Installed in the project but not actually used — `bcryptjs` does the real work |
| `zod` | Checks that incoming data (like a transfer request) looks correct |
| `cookie-parser` | Reads the login token from a browser cookie |
| `helmet` | Adds safety headers to every response |
| `express-rate-limit` | Blocks someone from trying to log in too many times too fast |
| `express-async-errors` | Catches errors automatically so the server doesn't crash |
| `nodemailer` | Sends emails (like "your transfer went through") |
| `swagger-jsdoc` + `swagger-ui-express` | Builds and shows the API docs page |
| `dotenv` | Loads secret settings from the `.env` file |
| `nodemon` | Restarts the server automatically while coding |

---

## Why Certain Choices Were Made

**Why MongoDB, and not a normal SQL database?**
MongoDB doesn't lock rows the same way SQL does, so this project adds its own safety check (a number called `lockVersion`) to catch two transfers happening at the exact same time. MongoDB was picked because it's fast to build with, and the code handles the tricky safety part itself instead of leaning on the database for it.

**Why not just store one "balance" number per account?**
Because a single number can get out of sync if something goes wrong halfway through. Instead, the balance is worked out by adding up every entry in the history log. This means nothing can go missing without leaving a trace, and the balance can never "drift" from what actually happened.

**Why send the login token in two places (a cookie AND the response)?**
Websites like using cookies. Mobile apps and other programs like grabbing the token directly. Sending both means the same login system works for everyone.

---

## Project Structure

```
src/
├── app.js              # sets up the server, security, docs page, and routes
├── controllers/
│   ├── auth.controller.js         # sign up, log in, log out
│   ├── account.controller.js      # create/list accounts, check balance
│   └── transaction.controller.js  # transfer money, add starting funds
├── models/
│   ├── user.model.js        # user info + password hashing
│   ├── account.model.js     # accounts + balance calculation
│   ├── ledger.model.js      # the history log entries (can't be edited)
│   ├── transaction.model.js # each transfer's details and status
│   └── blackList.model.js   # logged-out tokens that are no longer valid
├── routes/           # connects each URL to the right controller
├── middleware/
│   ├── auth.middleware.js       # checks if you're logged in
│   └── validate.middleware.js   # checks if your request data is valid
├── services/
│   ├── account.service.js  # helper for looking up an account's balance
│   └── email.service.js    # sends all the emails
└── config/
    ├── db.config.js        # connects to the database
    ├── constants.js        # a list of possible transfer statuses
    └── swagger.config.js   # sits in the project but isn't actually used (see below)
```

The code is split into clear layers: a request comes in through a **route**, gets checked by **middleware**, then a **controller** runs the actual logic, using **models** to read and write the database.

---

## The Data (Database Models)

**User**
- `email` — must be unique, always saved in lowercase
- `name` — required
- `password` — must be at least 8 characters, saved as a hash (never as plain text)
- `systemUser` — true/false; marks the one special account that's allowed to add starting funds to other accounts

**Account**
- `user` — who owns this account
- `lockVersion` — a number that goes up by 1 every time this account is used in a transfer, so the database can catch two transfers happening at once
- `status` — `ACTIVE`, `FROZEN`, or `CLOSED`
- `currency` — defaults to `INR`
- `getBalance()` — a function that adds up the history log to work out the current balance

**Ledger** — the history log, and it can never be changed once written
- `account`, `amount`, `transaction` (which transfer it belongs to), `type` (`DEBIT` or `CREDIT`)
- The code literally blocks any attempt to update or delete an entry — it throws an error if you try

**Transaction**
- `fromAccount`, `toAccount`, `amount`
- `status` — `PENDING`, `COMPLETED`, `FAILED`, or `REVERSED`
- `idempotencyKey` — a unique ID for the request, so sending it twice by accident is safe

**TokenBlacklist**
- Stores login tokens that were logged out, so they stop working right away
- These get auto-deleted from the database after 3 days, which is how long a token lasts anyway

---

## API Endpoints

| Method | Path | Login Needed? | What It Does |
|---|---|---|---|
| POST | `/api/auth/register` | No | Make a new account, hash the password, log you in |
| POST | `/api/auth/login` | No | Check your password and log you in |
| POST | `/api/auth/logout` | No | Blacklist your token so it stops working |
| POST | `/api/accounts` | Yes | Create a new money account for you |
| GET | `/api/accounts` | Yes | Show all of your accounts |
| GET | `/api/accounts/balance/:accountId` | Yes | Show the balance of one of your accounts |
| POST | `/api/transactions` | Yes | Send money from one account to another |
| POST | `/api/transactions/system/initial-funds` | Yes, system account only | Add starting money to an account |

Login tokens last 3 days. You can only try to log in 5 times every 15 minutes from the same IP address.

---

## How a Transfer Actually Works, Step by Step

1. Check the request data is valid
2. Look up both accounts, and make sure you actually own the account you're sending from
3. Make sure both accounts are `ACTIVE`
4. Check if this exact request (same idempotency key) already ran — if it did, just return that old result instead of doing it again
5. Start a database transaction — this makes sure everything below either all happens, or none of it does
6. Bump up the sender's `lockVersion` by 1 — this is the trick that stops two transfers from racing each other
7. Add up the sender's history log to get their real current balance
8. If there isn't enough money, stop here and send back an error
9. Save a new transfer record marked `PENDING`
10. Write the DEBIT entry (money leaving the sender)
11. Wait a little bit if `TRANSACTION_DELAY_MS` is set (see the warning below)
12. Write the CREDIT entry (money arriving for the receiver)
13. Mark the transfer as `COMPLETED`
14. Save everything for real (commit the transaction)
15. Send a "your transfer worked" email — but don't wait around for the email to actually send before replying to the user

---

## How This Stops Money Being Spent Twice

Imagine two transfer requests hit the same account at almost the exact same second. Without any protection, both could check the balance, both see "yes there's enough money," and both go through — even though there wasn't really enough for both. That's called double-spending.

**How this project stops it:**
- Every transfer runs inside a database transaction that gets a clean, consistent snapshot of the data
- Bumping up `lockVersion` inside that transaction means MongoDB notices if two transfers are touching the same account at once
- Whichever transfer loses that race gets an error and is stopped — it does **not** quietly try again on its own
- The person (or app) making that request has to send it again themselves

**Being honest here:** there is no auto-retry code in this project. Some earlier docs claimed there was a special retry function — that was wrong. If a transfer loses the race, it just fails, and it's up to the caller to try again.

---

## Security

- Every protected route checks your login token, whether it's in a cookie or in the request header
- Logging out blacklists your token so it can't be reused
- Passwords are always hashed before being saved
- Login attempts are limited to 5 every 15 minutes per IP address
- Helmet adds safe security headers to every response
- All incoming data is checked with Zod before anything happens with it
- You can only send money from an account you own
- Only a special "system" account can add starting funds to other accounts

---

## Setup

1. Clone the project and run `npm install`
2. Make a `.env` file:

```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=8080                     # optional, uses 8080 if you skip this
TRANSACTION_DELAY_MS=0        # optional — see the warning below
EMAIL_USER=your_gmail_address
CLIENT_ID=gmail_oauth2_client_id
CLIENT_SECRET=gmail_oauth2_client_secret
REFRESH_TOKEN=gmail_oauth2_refresh_token
```

3. Run `npm start` (or `npm run dev` so it restarts itself while you code)

> ⚠️ **Watch out:** if you don't set `TRANSACTION_DELAY_MS`, every single transfer will pause for **15 seconds** in the middle. This was probably added on purpose to make it easier to test what happens when two transfers race each other. Set it to `0` if you want normal, fast responses.

---

## What's Not Built Yet (On Purpose)

- No automated tests
- No auto-retry when a transfer loses a race — the caller has to try again
- There's a `swagger.config.js` file that isn't actually used anywhere — small leftover cleanup item
- No way to make someone a system user except by editing the database directly
- No way to undo or refund a transfer
- No pagination when listing accounts or history
- No CI/CD or Docker setup
- If an email fails to send, it just gets logged — nothing tells the user

These were left out on purpose to keep the project focused on the ledger and safety logic — not because they were forgotten.

---

## License

MIT