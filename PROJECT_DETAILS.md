# Project Details

## 1. What This System Does

This backend keeps track of money the way a bank does — with a history log, not just a single "balance" number. Every time money moves, two entries get written: a `DEBIT` for the account losing money, and a `CREDIT` for the account gaining money. The balance you see is never stored directly — it's always worked out by adding up the history log. This makes it very hard for the numbers to quietly go wrong.

## 2. Project Folder Structure

```
src/
├── app.js
├── controllers/
│   ├── auth.controller.js
│   ├── account.controller.js
│   └── transaction.controller.js
├── models/
│   ├── user.model.js
│   ├── account.model.js
│   ├── ledger.model.js
│   ├── transaction.model.js
│   └── blackList.model.js
├── routes/
│   ├── auth.routes.js
│   ├── account.routes.js
│   └── transaction.routes.js
├── middleware/
│   ├── auth.middleware.js
│   └── validate.middleware.js
├── services/
│   ├── account.service.js
│   └── email.service.js
└── config/
    ├── db.config.js
    ├── constants.js
    └── swagger.config.js   ← this file exists but is not used (explained below)
```

- **controllers/** — the code that actually runs when a request comes in
  - `auth.controller.js` — sign up, log in, log out
  - `account.controller.js` — create an account, list accounts, check a balance
  - `transaction.controller.js` — send money, add starting funds
- **models/** — the shape of the data stored in MongoDB
  - `user.model.js` — user info, password hashing, the `systemUser` flag
  - `account.model.js` — accounts, the `lockVersion` safety number, balance math
  - `ledger.model.js` — the history log, which can never be edited
  - `transaction.model.js` — each transfer's details, status, and unique key
  - `blackList.model.js` — tokens that were logged out and should stop working
- **routes/** — matches a URL like `/api/accounts` to the right controller function
- **middleware/**
  - `auth.middleware.js` — checks you're logged in before letting a request through; also has a stricter version for the system account
  - `validate.middleware.js` — checks incoming data against a set of rules before it reaches a controller
- **services/**
  - `account.service.js` — a small helper for looking up an account and its balance
  - `email.service.js` — sends every email the app sends out
- **config/**
  - `db.config.js` — connects to MongoDB
  - `constants.js` — the list of transfer statuses
  - `swagger.config.js` — a leftover file with its own API-docs settings. **It's never actually loaded anywhere** — `app.js` sets up its own docs settings directly instead, so this file has no effect right now.

The code is organized in layers: a **route** receives the request, **middleware** checks it, a **controller** does the real work, and a **model** talks to the database. Keeping the transfer logic directly inside the controller (instead of adding another layer) was a choice to keep things simple and easy to follow for a project this size.

## 3. Every Tool Used, and What It's For

- `bcrypt` — installed, but **not actually used** anywhere in the code
- `bcryptjs` — this is the one that's really used, for hashing and checking passwords in `user.model.js`
- `cookie-parser` — reads the login token out of a browser cookie
- `dotenv` — loads settings from the `.env` file
- `express` — runs the web server
- `express-async-errors` — catches errors from `async` functions automatically, so one mistake doesn't crash the whole server
- `express-rate-limit` — stops someone from spamming the login page
- `helmet` — adds safety-related headers to every response
- `jsonwebtoken` — makes and checks login tokens
- `mongoose` — the library used to talk to MongoDB and define what the data looks like
- `nodemailer` — sends emails
- `nodemon` — restarts the server automatically while coding (only used during development)
- `swagger-jsdoc` / `swagger-ui-express` — build and show the interactive API docs page
- `zod` — checks that incoming data is actually valid before doing anything with it

## 4. Why Certain Choices Were Made

### Why MongoDB, not a regular SQL database?
MongoDB doesn't lock a row the way SQL databases can. So this project builds its own safety check instead — a number called `lockVersion` that goes up every time an account is used, so the database can catch two transfers happening at the same moment. MongoDB was picked for how quickly you can build with it, and the code does the safety work itself rather than relying on the database to do it automatically.

### Why not just keep one balance number per account?
Because a single stored number can quietly get out of sync if something crashes partway through an update. Instead, the balance is always calculated fresh by adding up the history log. Nothing can go missing without leaving a trace, and the balance can never end up wrong without a reason.

### Why send the login token in a cookie AND in the response body?
Websites like to use cookies automatically. Mobile apps and other programs like to grab the token themselves and send it in a header. Doing both means the same login system works well for either kind of client.

## 5. The Data Models, in Detail

### `user.model.js`
- `email` — must be unique, gets lowercased and trimmed automatically, checked against a pattern to make sure it looks like a real email
- `name` — required
- `password` — must be at least 8 characters, gets hashed before being saved, and is hidden by default when you fetch a user (you have to ask for it specifically)
- `systemUser` — true or false; marks the one special account allowed to add starting funds to other accounts; can't be changed once set
- Right before saving, the code automatically hashes the password if it was changed. There's also a `comparePassword()` function that checks a typed-in password against the saved hash.

### `account.model.js`
- `user` — who owns this account, required
- `lockVersion` — starts at 0, goes up by 1 every time the account is used in a transfer; this is what makes concurrent transfers safe
- `status` — `ACTIVE`, `FROZEN`, or `CLOSED` (starts as `ACTIVE`)
- `currency` — starts as `INR`
- `getBalance()` — adds up every ledger entry for this account (all CREDITs minus all DEBITs) to work out the real balance; can optionally read inside an active database transaction for consistency

### `ledger.model.js`
- `account` — which account this entry belongs to
- `amount` — how much money
- `transaction` — which transfer this entry is part of
- `type` — `DEBIT` or `CREDIT`
- I checked the actual code: it blocks every possible way to update or delete an entry (`updateOne`, `updateMany`, `findOneAndUpdate`, `replaceOne`, `deleteOne`, `deleteMany`, `findOneAndDelete`, `findOneAndReplace`) and throws an error every time one is attempted. So this really is permanent — it's not just a comment saying "please don't edit this."

### `transaction.model.js`
- `fromAccount` / `toAccount` — the two accounts involved
- `amount` — must be a positive number
- `status` — `PENDING`, `COMPLETED`, `FAILED`, or `REVERSED`
- `idempotencyKey` — a required, unique ID for each transfer request, which is what makes retrying a request safe

### `blackList.model.js`
- `token` — stores a login token that was logged out, so it stops working right away
- These entries get automatically deleted from the database after 3 days — the same amount of time a token would have lasted anyway, so the blacklist never grows forever

## 6. Every API Endpoint, Explained

### `POST /api/auth/register`
- Checks the email, password, and name are valid
- Makes sure no one else already used that email
- Creates the user (the password gets hashed automatically)
- Signs a login token that lasts 3 days, sends it back as a cookie
- Also sends the token back in the response body
- Sends a welcome email in the background — doesn't make you wait for it
- Errors: `422` if the email is taken, `400` if something in the request is invalid, `500` for unexpected problems

### `POST /api/auth/login`
- Checks the email and password are valid
- Looks up the user, including their hidden password field
- Compares the typed password to the saved hash
- Sends back a login token
- Errors: `401` if the email or password is wrong

### `POST /api/auth/logout`
- Grabs your token from the cookie or the header
- Adds it to the blacklist so it can't be used again
- Clears your cookie

### `POST /api/accounts`
- Needs you to be logged in
- Creates a new account owned by you

### `GET /api/accounts`
- Needs you to be logged in
- Shows every account you own

### `GET /api/accounts/balance/:accountId`
- Needs you to be logged in
- Shows the balance for one of your accounts
- Errors: `404` if that account doesn't exist or isn't yours

### `POST /api/transactions`
- Needs you to be logged in
- Checks both accounts exist, that you own the sending account, and both are `ACTIVE`
- Checks if this exact request already ran (using the idempotency key) before doing anything
- Runs everything inside one safe database transaction
- Errors: `403` if you don't own the sending account, `400` if an account is invalid/inactive or there isn't enough money

### `POST /api/transactions/system/initial-funds`
- Only works if you're logged in as the special system account
- Finds the account to fund and your own system account
- Creates the transfer and both ledger entries inside one transaction
- Errors: `400` if the target account or your system account can't be found
- **Worth knowing:** unlike a normal transfer, this one doesn't check for a repeated idempotency key first, and doesn't check if the system account has enough balance before crediting money. That's fine for a trusted, private tool used to seed test accounts, but it's not built to be a general-purpose transfer endpoint.

## 7. A Transfer, Step by Step

Here's exactly what happens when someone sends money, in order:

1. Check the request data is valid
2. Look up both accounts
3. Make sure the sender actually owns the account they're sending from
4. Make sure both accounts are `ACTIVE`
5. Check if this exact request already happened before (using the idempotency key) — if it did, just return that old result
6. Start a database transaction, so everything below either all happens together or none of it does
7. Bump the sender's `lockVersion` up by 1 — this is the trick that catches two transfers racing each other
8. Add up the sender's history log to get their real current balance
9. If there isn't enough money, stop and send back an error
10. Save a new transfer record, marked `PENDING`
11. Write the DEBIT entry for the sender
12. Pause for a bit if `TRANSACTION_DELAY_MS` is set (see the warning further down)
13. Write the CREDIT entry for the receiver
14. Mark the transfer `COMPLETED`
15. Actually save everything (commit), then send a "transfer successful" email in the background

If step 5 was missing, sending the same request twice by accident could create two transfers. If everything wasn't wrapped in one transaction, a crash partway through could leave money "leaving" without ever "arriving." If step 7 was missing, two transfers could both check the balance at the same time, both think there's enough money, and both go through.

## 8. How Double-Spending Is Actually Prevented

A "race condition" here means two transfer requests hitting the same account at almost the same instant. Without protection, both could check the balance, both see enough money, and both go through — even though there really wasn't enough for both.

**Here's what actually stops it:**
- Every transfer runs inside a database transaction that gets a clean, frozen view of the data from the moment it started
- Bumping `lockVersion` up by 1, before checking the balance, means the account document gets written to — and if two transfers try to write to that same document at once, MongoDB notices the conflict
- Whichever transfer loses that conflict gets an error from MongoDB (called a "transient transaction error")

**Being fully honest about this part:** the code does **not** catch that error and quietly try again on its own. The failing transfer's transaction is cancelled, and the error goes back to whoever made the request — they have to send it again themselves. There is no custom "keep retrying automatically" function anywhere in this codebase. If you ever come across older notes claiming there was one, that was a mistake — it's not real.

Without the `lockVersion` trick, none of this safety would work, because creating new history-log entries alone doesn't touch any shared piece of data — MongoDB would have nothing to notice a conflict on.

## 9. Security

- Every protected route checks your login token, whether it came from a cookie or a header
- Logging out blacklists your token immediately, even though the token itself would still technically be valid
- Passwords are always hashed before being saved, and are hidden by default when reading user data
- Login attempts are limited to 5 every 15 minutes from the same IP address
- Helmet adds safe security headers to every response
- Every request's data is checked with Zod before a controller ever touches it
- You can only send money out of an account you actually own
- Only the special system account can add starting funds to other accounts, and that's double-checked with its own separate middleware

## 10. What's Not Built Yet (On Purpose)

- No automated tests
- No automatic retry when a transfer loses a race — the person or app making the request has to try again themselves
- `src/config/swagger.config.js` exists but isn't loaded anywhere — a small leftover file that could be cleaned up
- No way to make someone a system user except by editing the database directly
- No way to undo or refund a transfer once it's done
- No pagination when listing accounts or transfer history (fine for small amounts of data, would need adding for a lot of it)
- No automatic testing/deployment pipeline (CI/CD) or Docker setup
- If sending an email fails, it just gets logged quietly — nothing tells the user
- If you forget to set `TRANSACTION_DELAY_MS`, every transfer pauses for 15 seconds — this looks like a bug at first, but it's probably there on purpose to make race conditions easy to demonstrate
- The system-funded "initial funds" endpoint skips the idempotency and balance checks that a normal transfer has — fine for a trusted internal tool, not something to open up publicly as-is

## 11. Interview Questions This Project Can Answer

1. **Why use database transactions instead of just a balance number?**
   Because the balance is worked out from the history log, not stored directly. Transactions make sure that all the pieces of one transfer (the record plus both ledger entries) either all save together, or none of them do.

2. **What is idempotency, and why does it matter here?**
   It stops the same request from accidentally happening twice. Every transfer request has a unique key — if that key shows up again, the old result gets returned instead of doing the transfer a second time.

3. **Why can't the history log entries be edited?**
   Because they're the proof of what actually happened. If they could be changed, you could never fully trust the balance again. The code enforces this by throwing an error on any attempt to update or delete one.

4. **How do you actually stop the same money being spent twice?**
   By combining a database transaction with a number (`lockVersion`) that gets bumped up during the transfer — this gives the database something real to detect a conflict on. If two transfers collide, one of them fails outright; it's not retried automatically.

5. **Why not use a simpler kind of locking?**
   MongoDB doesn't support the same kind of "lock this row while I use it" system that SQL databases have. This project works around that with the `lockVersion` trick, which gets the same safety without holding anything locked the whole time.

6. **What happens if the email server is down?**
   Nothing bad from the user's side — sending the email doesn't block the response. If it fails, it just gets logged on the server, and the transfer still counts as successful.

7. **Why does the app send the login token two different ways?**
   So it works well for both browser-based apps (which like cookies) and other apps or scripts (which like grabbing the token directly).

8. **What does the system-user check actually do?**
   It checks your login token, makes sure it isn't blacklisted, and then checks that your account has the special `systemUser` flag turned on — only then are you allowed to add starting funds to accounts.

9. **What would break if the `lockVersion` step was removed?**
   Two transfers could both read the same balance at the same time and both go through — because just creating new history-log entries doesn't touch anything the database can use to spot a conflict.

10. **How does checking a balance make sure you're looking at the right account?**
    The lookup uses both the account's ID and (if given) the user's ID, so you can only see a balance for an account that's actually yours. If nothing matches, it throws a clear "account not found" error.

11. **Does a failed transfer get retried by the system automatically?**
    No — and it's worth being clear about this, since it's a common point of confusion. There's no automatic retry logic. If a transfer fails because of a conflict, it's up to whoever sent the request to try it again.