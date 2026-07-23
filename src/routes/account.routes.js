const express = require("express")
const {authMiddleware} = require("../middleware/auth.middleware")
const router = express.Router()
const accountController = require("../controllers/account.controller")

/**
 * POST /api/accounts/
 * Create a new account
 * Protected route
 */
router.post("/", authMiddleware, accountController.createAccountController)


/**
 * - GET /api/accounts/
 * - Get all accounts of the logged-in user
 * - Protected Route
 */

router.get("/", authMiddleware, accountController.getUserAccountsController)



/**
 * - GET /api/accounts/balance/:accountId
 */
router.get("/balance/:accountId", authMiddleware, accountController.getAccountBalanceController)



module.exports = router