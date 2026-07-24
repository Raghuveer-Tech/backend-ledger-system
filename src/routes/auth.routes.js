const express = require("express")
const authController = require("../controllers/auth.controller");
const validate = require("../middleware/validate.middleware")

const router = express.Router()

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *               name:
 *                 type: string
 *                 minLength: 1
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             example:
 *               user:
 *                 _id: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 email: "user@example.com"
 *                 name: "John Doe"
 *               token: "jwt-token"
 *       422:
 *         description: Email already exists
 *         content:
 *           application/json:
 *             example:
 *               message: "User already exists with email."
 *               status: "failed"
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             example:
 *               message: "[error details]"
 *               status: "fail"
 */
router.post("/register", validate(authController.registerSchema), authController.userRegisterController)

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Authenticate a user
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             example:
 *               user:
 *                 _id: "64a1f2a2b5c3e6f8a1d2b3c4"
 *                 email: "user@example.com"
 *                 name: "John Doe"
 *               token: "jwt-token"
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             example:
 *               message: "Email or password is Invaild"
 */
router.post("/login", validate(authController.loginSchema), authController.userLoginController)

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout the current user
 *     tags:
 *       - Auth
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             example:
 *               message: "User logged out successfully"
 */
router.post("/logout", authController.userLogoutController)


module.exports = router