const express = require("express")
const {authMiddleware} = require("../middleware/auth.middleware")
const router = express.Router()
const accountController = require("../controllers/account.controller")

/**
 * @swagger
 * /api/accounts:
 *   post:
 *     summary: Create a new account for the authenticated user
 *     tags:
 *       - Accounts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Account created successfully
 *         content:
 *           application/json:
 *             example:
 *               account:
 *                 _id: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 user: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 status: "ACTIVE"
 *                 currency: "INR"
 *                 lockVersion: 0
 *                 createdAt: "2026-07-24T00:00:00.000Z"
 *                 updatedAt: "2026-07-24T00:00:00.000Z"
 */
router.post("/", authMiddleware, accountController.createAccountController)


/**
 * @swagger
 * /api/accounts:
 *   get:
 *     summary: Get all accounts owned by the authenticated user
 *     tags:
 *       - Accounts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User accounts returned successfully
 *         content:
 *           application/json:
 *             example:
 *               accounts:
 *                 - _id: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                   user: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                   status: "ACTIVE"
 *                   currency: "INR"
 *                   lockVersion: 0
 *                   createdAt: "2026-07-24T00:00:00.000Z"
 *                   updatedAt: "2026-07-24T00:00:00.000Z"
 */
router.get("/", authMiddleware, accountController.getUserAccountsController)



/**
 * @swagger
 * /api/accounts/balance/{accountId}:
 *   get:
 *     summary: Get the derived balance for a user-owned account
 *     tags:
 *       - Accounts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: accountId
 *         schema:
 *           type: string
 *         required: true
 *         description: Account ID
 *     responses:
 *       200:
 *         description: Account balance returned successfully
 *         content:
 *           application/json:
 *             example:
 *               accountId: "64a1f2a2b5c3e6f8a1d2b3c4"
 *               balance: 1200
 *       404:
 *         description: Account not found or not owned by the user
 *         content:
 *           application/json:
 *             example:
 *               message: "Account not found"
 */
router.get("/balance/:accountId", authMiddleware, accountController.getAccountBalanceController)



module.exports = router