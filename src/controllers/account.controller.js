const accountModel = require("../models/account.model")
const { getAccountBalance } = require("../services/account.service")

async function createAccountController(req, res) {
    const user = req.user;

    const account = await accountModel.create({
        user: user._id
    })

    res.status(201).json({
        account
    })
}


async function getUserAccountsController(req, res) {
    const accounts = await accountModel.find({ user: req.user._id });
    res.status(200).json({
        accounts
    })
}


async function getAccountBalanceController(req, res) {
    const { accountId } = req.params;
    try {
        const balance = await getAccountBalance(accountId, { userId: req.user._id })
        res.status(200).json({
            accountId,
            balance
        })
    } catch (err) {
        return res.status(404).json({ message: "Account not found" })
    }
}



module.exports = {
    createAccountController,
    getUserAccountsController,
    getAccountBalanceController
}