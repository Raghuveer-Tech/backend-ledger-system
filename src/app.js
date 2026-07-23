require("express-async-errors");
const express = require("express");
const cookieParser = require("cookie-parser")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")

const app = express();

app.use(helmet())
app.use(express.json()) //req.body data read 

app.use(cookieParser());

/**
 * - Routes required 
 */
const authRouter =  require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRoutes = require("./routes/transaction.routes")

/**
 * - User Routes
 */

app.get("/", (req, res) => {
    res.json({
        service: "Backend Ledger",
        status: "ok",
        message: "Ledger Service is up and running",
        apiBase: "/api/",
        availableEndpoints: [
            "/api/auth/register",
            "/api/auth/login",
            "/api/auth/logout",
            "/api/accounts",
            "/api/accounts/balance/:accountId",
            "/api/transactions",
            "/api/transactions/system/initial-funds"
        ]
    })
})

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many requests from this IP, please try again later.",
        status: "fail"
    }
})

app.use("/api/auth", authLimiter, authRouter)
app.use("/api/accounts", accountRouter)
app.use("/api/transactions", transactionRoutes)

app.use((err, req, res, next) => {
    console.error(err)

    res.status(err.statusCode || err.status || 500).json({
        message: err.message || "Internal Server Error",
        status: err.status || "error"
    })
})

module.exports = app;