const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken")
const tokenBlackListModel = require("../models/blackList.model")

function getTokenFromRequest(req) {
    return req.cookies.token || req.headers.authorization?.split(" ")[1]
}

async function verifyRequestToken(req, res, selectFields = "") {
    const token = getTokenFromRequest(req)

    if (!token) {
        res.status(401).json({
            message: "Unauthorized access, token is missing"
        })
        return null
    }

    const isTokenBlacklisted = await tokenBlackListModel.findOne({ token })
    if (isTokenBlacklisted) {
        res.status(401).json({
            message: "Unauthorized access, token is blacklisted"
        })
        return null
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
        return null
    }

    const query = userModel.findById(decoded.userId)
    if (selectFields) {
        query.select(selectFields)
    }

    const user = await query
    if (!user) {
        res.status(401).json({
            message: "Unauthorized access, user not found"
        })
        return null
    }

    return user
}

async function authMiddleware(req, res, next) {
    const user = await verifyRequestToken(req, res)
    if (!user) return

    req.user = user
    next()
}

async function authSystemUserMiddleware(req, res, next) {

    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]

    if (!token) {
        return res.status(401).json({
            message: "Unauthorized access, token is missing"
        })
    }

    const isTokenBlacklisted = await tokenBlackListModel.findOne({ token })

    if (isTokenBlacklisted) {
        return res.status(401).json({
            message: "Unauthorized access, token is blacklisted"
        })
    }



    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById(decoded.userId).select("+systemUser")
        if (!user) {
            return res.status(401).json({
                message: "Unauthorized access, user not found"
            })
        }

        if (!user.systemUser) {
            return res.status(403).json({
                message: "Forbidden access, not a system user"
            })
        }

        req.user = user

        return next()
    }
    catch (err) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }

}




module.exports = {
    authMiddleware,
    authSystemUserMiddleware
};
