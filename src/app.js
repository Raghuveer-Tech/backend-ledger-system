require("dotenv").config();
require("express-async-errors");
const express = require("express");
const cookieParser = require("cookie-parser")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")
const swaggerJsdoc = require("swagger-jsdoc")
const swaggerUi = require("swagger-ui-express")

const app = express();

app.use(helmet())
app.use(express.json()) //req.body data read 

app.use(cookieParser());

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Backend Ledger API",
      version: "1.0.0",
      description: "A double-entry ledger backend with idempotent transfers, immutable ledger entries, and race-condition-safe concurrent transactions."
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 8080}`,
        description: "Local development server"
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      }
    }
  },
  apis: ["./src/routes/*.js"]
}

const swaggerSpec = swaggerJsdoc(swaggerOptions)
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec))

/**
 * - Routes required 
 */
const authRouter =  require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRoutes = require("./routes/transaction.routes")

/**
 * - User Routes
 */

// Redirect root to Swagger UI documentation
app.get("/", (req, res) => {
    res.redirect("/api-docs")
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