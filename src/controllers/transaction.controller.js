const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model")
const emailService = require("../services/email.service")
const mongoose = require("mongoose")
const { STATUS } = require("../config/constants")
const { z } = require("zod")

const createTransactionSchema = z.object({
    fromAccount: z.string().min(1),
    toAccount: z.string().min(1),
    amount: z.number().positive(),
    idempotencyKey: z.string().min(1)
})

const createInitialFundsTransactionSchema = z.object({
    toAccount: z.string().min(1),
    amount: z.number().positive(),
    idempotencyKey: z.string().min(1)
})

const TRANSACTION_OPTIONS = {
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority" },
    readPreference: "primary"
}

/**
 * - Create a new transaction
 * THE 10-STEP TRANSFER FLOW:
     * 1. Validate request
     * 2. Validate idempotency key
     * 3. Check account status
     * 4. Derive sender balance from ledger
     * 5. Create transaction (PENDING)
     * 6. Create DEBIT ledger entry
     * 7. Create CREDIT ledger entry
     * 8. Mark transaction COMPLETED
     * 9. Commit MongoDB session
     * 10. Send email notification
 */

async function createTransaction(req, res) {

    const { fromAccount, toAccount, amount, idempotencyKey } = req.body

    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
    })

    if (fromUserAccount && String(fromUserAccount.user) !== String(req.user._id)) {
        return res.status(403).json({ message: "Not authorized to debit this account" })
    }

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if (!fromUserAccount || !toUserAccount) {
        return res.status(400).json({
            message: "Invalid fromAccount or toAccount"
        })
    }

    /**
     * 2. Validate idempotency key
     */

    const isTransactionAlreadyExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    })

    if (isTransactionAlreadyExists) {
        if (isTransactionAlreadyExists.status === STATUS.COMPLETED) {
            return res.status(200).json({
                message: "Transaction already processed",
                transaction: isTransactionAlreadyExists
            })
        }

        if (isTransactionAlreadyExists.status === STATUS.PENDING) {
            return res.status(200).json({
                message: "Transaction is still processing",
            })
        }

        if (isTransactionAlreadyExists.status === STATUS.FAILED) {
            return res.status(500).json({
                message: "Transaction processing failed, please retry"
            })
        }

        if (isTransactionAlreadyExists.status === STATUS.REVERSED) {
            return res.status(500).json({
                message: "Transaction was reversed, please retry"
            })
        }
    }

    /**
     * 3. Check account status
     */

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Both fromAccount and toAccount must be ACTIVE to process transaction"
        })
    }

    let transaction;
    const session = await mongoose.startSession()
    try {
        await session.withTransaction(async () => {
            await accountModel.updateOne(
                { _id: fromAccount },
                { $inc: { lockVersion: 1 } },
                { session }
            )

            const balance = await fromUserAccount.getBalance({ session })

            if (balance < amount) {
                const error = new Error(`Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`)
                error.statusCode = 400
                throw error
            }

            transaction = (await transactionModel.create([{
                fromAccount,
                toAccount,
                amount,
                idempotencyKey,
                status: STATUS.PENDING
            }], { session }))[0]

            await ledgerModel.create([{
                account: fromAccount,
                amount: amount,
                transaction: transaction._id,
                type: "DEBIT"
            }], { session })

            const delayMs = process.env.TRANSACTION_DELAY_MS ? Number(process.env.TRANSACTION_DELAY_MS) : 6000
            if (delayMs > 0) {
                await new Promise((resolve) => setTimeout(resolve, delayMs))
            }

            await ledgerModel.create([{
                account: toAccount,
                amount: amount,
                transaction: transaction._id,
                type: "CREDIT"
            }], { session })

            transaction = await transactionModel.findOneAndUpdate(
                { _id: transaction._id },
                { status: STATUS.COMPLETED },
                { new: true, session }
            )
        }, TRANSACTION_OPTIONS)
    } catch (error) {
        if (session) {
            try {
                if (session.inTransaction()) {
                    await session.abortTransaction()
                }
            } catch (e) {
                // ignore abort errors
            }
        }
        emailService.sendTransactionFailureEmail(req.user.email, req.user.name, amount, toAccount)
            .catch((err) => {
                console.error("Transaction failure email failed", err)
            })


        if (error.code === 11000 && error.keyPattern && error.keyPattern.idempotencyKey) {
            return res.status(409).json({
                message: "A transaction with this idempotency key is already being processed",
                status: "fail"
            })
        }

        if (error.statusCode === 400) {
            return res.status(400).json({
                message: error.message,
                status: "fail"
            })
        }

        throw error
    } finally {
        if (session) {
            try {
                session.endSession()
            } catch (e) {
                // ignore endSession errors
            }
        }
    }
    /**
     * 10. Send email notification
     */
    emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)
        .catch((err) => {
            console.error("Transaction email failed", err)
        })

    return res.status(201).json({
        message: "Transaction completed successfully",
        transaction: transaction
    })

}

async function createInitialFundsTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if (!toUserAccount) {
        return res.status(400).json({
            message: "Invalid toAccount"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        user: req.user._id
    })

    if (!fromUserAccount) {
        return res.status(400).json({
            message: "System user account not found"
        })
    }


    const session = await mongoose.startSession()
    let transaction
    try {
        await session.withTransaction(async () => {
            transaction = new transactionModel({
                fromAccount: fromUserAccount._id,
                toAccount,
                amount,
                idempotencyKey,
                status: STATUS.PENDING
            })

            await ledgerModel.create([{
                account: fromUserAccount._id,
                amount: amount,
                transaction: transaction._id,
                type: "DEBIT"
            }], { session })

            await ledgerModel.create([{
                account: toAccount,
                amount: amount,
                transaction: transaction._id,
                type: "CREDIT"
            }], { session })

            transaction.status = STATUS.COMPLETED
            await transaction.save({ session })
        }, TRANSACTION_OPTIONS)

        emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)
            .catch((err) => {
                console.error("Transaction email failed", err)
            })

        return res.status(201).json({
            message: "Initial funds transaction completed successfully",
            transaction: transaction
        })
    } catch (error) {
        if (session && session.inTransaction()) {
            try {
                await session.abortTransaction()
            } catch (e) {
                // ignore abort errors
            }
        }

        throw error
    } finally {
        if (session) {
            try {
                session.endSession()
            } catch (e) {
                // ignore endSession errors
            }
        }
    }


}

module.exports = {
    createTransaction,
    createInitialFundsTransaction,
    createTransactionSchema,
    createInitialFundsTransactionSchema
}