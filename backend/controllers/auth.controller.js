const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifySignature } = require('../middleware/auth');

/**
 * Generate JWT token
 */
const generateToken = (walletAddress) => {
  return jwt.sign(
    { walletAddress },
    process.env.JWT_SECRET || 'default_secret_key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * @desc    Register new user
 * @route   POST /api/auth/register
 * @access  Public
 */
exports.register = async (req, res, next) => {
  try {
    const { walletAddress, name, email, role, location, contactDetails } = req.body;

    // Check if user already exists
    let user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (user) {
      return res.status(400).json({
        success: false,
        message: 'User with this wallet address already exists'
      });
    }

    // Create new user
    user = new User({
      walletAddress: walletAddress.toLowerCase(),
      name,
      email,
      role,
      location,
      contactDetails
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Awaiting approval.',
      data: {
        walletAddress: user.walletAddress,
        name: user.name,
        role: user.role,
        isApproved: user.isApproved,
        nonce: user.nonce
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get nonce for wallet signature
 * @route   GET /api/auth/nonce/:walletAddress
 * @access  Public
 */
exports.getNonce = async (req, res, next) => {
  try {
    const { walletAddress } = req.params;

    let user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found. Please register first.'
      });
    }

    res.json({
      success: true,
      data: {
        nonce: user.nonce,
        message: `Sign this message to authenticate: ${user.nonce}`
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login with wallet signature
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  try {
    const { walletAddress, signature } = req.body;

    // Find user
    const user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found. Please register first.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated.'
      });
    }

    // Verify signature
    const message = `Sign this message to authenticate: ${user.nonce}`;
    const isValid = verifySignature(message, signature, walletAddress);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid signature'
      });
    }

    // Generate new nonce for next login
    user.generateNonce();
    await user.save();

    // Generate JWT token
    const token = generateToken(user.walletAddress);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          walletAddress: user.walletAddress,
          name: user.name,
          email: user.email,
          role: user.role,
          isApproved: user.isApproved,
          location: user.location
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findOne({ walletAddress: req.walletAddress })
      .select('-nonce');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, email, location, contactDetails, profileImage } = req.body;

    const user = await User.findOne({ walletAddress: req.walletAddress });

    if (name) user.name = name;
    if (email) user.email = email;
    if (location) user.location = location;
    if (contactDetails) user.contactDetails = contactDetails;
    if (profileImage) user.profileImage = profileImage;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Refresh nonce for security
 * @route   POST /api/auth/refresh-nonce
 * @access  Private
 */
exports.refreshNonce = async (req, res, next) => {
  try {
    const user = await User.findOne({ walletAddress: req.walletAddress });

    user.generateNonce();
    await user.save();

    res.json({
      success: true,
      message: 'Nonce refreshed successfully',
      data: {
        nonce: user.nonce
      }
    });
  } catch (error) {
    next(error);
  }
};
