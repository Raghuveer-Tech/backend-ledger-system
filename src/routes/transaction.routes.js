const { Router } = require("express");
const { authMiddleware, authSystemUserMiddleware } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware")

const transactionController = require("../controllers/transaction.controller")


const transactionRoutes = Router();


/**
 * @swagger
 * /api/transactions:
 *   post:
 *     summary: Create a new transfer transaction
 *     tags:
 *       - Transactions
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fromAccount
 *               - toAccount
 *               - amount
 *               - idempotencyKey
 *             properties:
 *               fromAccount:
 *                 type: string
 *               toAccount:
 *                 type: string
 *               amount:
 *                 type: number
 *                 minimum: 0.01
 *               idempotencyKey:
 *                 type: string
 *     responses:
 *       201:
 *         description: Transaction completed successfully
 *         content:
 *           application/json:
 *             example:
 *               message: "Transaction completed successfully"
 *               transaction:
 *                 _id: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 fromAccount: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 toAccount: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 amount: 1000
 *                 idempotencyKey: "unique-key"
 *                 status: "COMPLETED"
 *       400:
 *         description: Invalid account or insufficient balance
 *         content:
 *           application/json:
 *             example:
 *               message: "Invalid fromAccount or toAccount"
 *       403:
 *         description: Unauthorized debit attempt
 *         content:
 *           application/json:
 *             example:
 *               message: "Not authorized to debit this account"
 *       500:
 *         description: Existing failed or reversed transaction
 *         content:
 *           application/json:
 *             example:
 *               message: "Transaction processing failed, please retry"
 */
transactionRoutes.post("/", authMiddleware, validate(transactionController.createTransactionSchema), transactionController.createTransaction)



/**
 * @swagger
 * /api/transactions/system/initial-funds:
 *   post:
 *     summary: Create initial funds transfer from a system user
 *     tags:
 *       - Transactions
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - toAccount
 *               - amount
 *               - idempotencyKey
 *             properties:
 *               toAccount:
 *                 type: string
 *               amount:
 *                 type: number
 *                 minimum: 0.01
 *               idempotencyKey:
 *                 type: string
 *     responses:
 *       201:
 *         description: Initial funds transaction completed successfully
 *         content:
 *           application/json:
 *             example:
 *               message: "Initial funds transaction completed successfully"
 *               transaction:
 *                 _id: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 fromAccount: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 toAccount: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 amount: 1000
 *                 idempotencyKey: "unique-key"
 *                 status: "COMPLETED"
 *       400:
 *         description: Invalid toAccount or system account not found
 *         content:
 *           application/json:
 *             example:
 *               message: "Invalid toAccount"
 */
transactionRoutes.post("/system/initial-funds", authSystemUserMiddleware, validate(transactionController.createInitialFundsTransactionSchema), transactionController.createInitialFundsTransaction)


module.exports = transactionRoutes;
