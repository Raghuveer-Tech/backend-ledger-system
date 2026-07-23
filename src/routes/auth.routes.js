const express = require("express")
const authController = require("../controllers/auth.controller");
const validate = require("../middleware/validate.middleware")

const router = express.Router()

// POST api/auth/register
router.post("/register", validate(authController.registerSchema), authController.userRegisterController)

// post /api/auth/login
router.post("/login", validate(authController.loginSchema), authController.userLoginController)

/**
 * - POST /api/auth/logout
 */
router.post("/logout", authController.userLogoutController)


module.exports = router