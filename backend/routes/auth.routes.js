const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validateRegistration, validateLogin } = require('../middleware/validation');
const { verifyToken } = require('../middleware/auth');

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 */
router.post('/register', validateRegistration, authController.register);

/**
 * @route   GET /api/auth/nonce/:walletAddress
 * @desc    Get nonce for wallet signature
 * @access  Public
 */
router.get('/nonce/:walletAddress', authController.getNonce);

/**
 * @route   POST /api/auth/login
 * @desc    Login with wallet signature
 * @access  Public
 */
router.post('/login', validateLogin, authController.login);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', verifyToken, authController.getProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', verifyToken, authController.updateProfile);

/**
 * @route   POST /api/auth/refresh-nonce
 * @desc    Refresh nonce for security
 * @access  Private
 */
router.post('/refresh-nonce', verifyToken, authController.refreshNonce);

module.exports = router;
