const accountModel = require("../models/account.model");

async function getAccountBalance(accountId, options = {}) {
    const { userId, session } = options;

    const accountQuery = { _id: accountId };
    if (userId) accountQuery.user = userId;

    let query = accountModel.findOne(accountQuery);
    if (session) {
        query = query.session(session);
    }

    const account = await query;
    if (!account) {
        const err = new Error("Account not found");
        err.code = "ACCOUNT_NOT_FOUND";
        throw err;
    }

    return await account.getBalance({ session });
}

module.exports = {
    getAccountBalance
};
