const {Router} = require("express");
const { authMiddleware, authSystemUserMiddleware } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware")

const transactionController = require("../controllers/transaction.controller") 


const transactionRoutes = Router();


/**
 * POST /api/transactions
 * Crete a new transaction
 */

transactionRoutes.post("/", authMiddleware, validate(transactionController.createTransactionSchema), transactionController.createTransaction)



/**
 * - POST /api/transactions/system/initial-funds
 * - Create initial funds transaction from system user
 */
transactionRoutes.post("/system/initial-funds", authSystemUserMiddleware, validate(transactionController.createInitialFundsTransactionSchema), transactionController.createInitialFundsTransaction)


module.exports = transactionRoutes;
