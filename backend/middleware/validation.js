const { body, param, validationResult } = require('express-validator');

/**
 * Middleware to check validation result
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

/**
 * Validation rules for user registration
 */
const validateRegistration = [
  body('walletAddress')
    .notEmpty().withMessage('Wallet address is required')
    .isEthereumAddress().withMessage('Invalid Ethereum address'),
  body('name')
    .notEmpty().withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['farmer', 'collector', 'miller', 'wholesaler', 'retailer'])
    .withMessage('Invalid role'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Location must not exceed 200 characters'),
  body('email')
    .optional()
    .isEmail().withMessage('Invalid email address'),
  validate
];

/**
 * Validation rules for login
 */
const validateLogin = [
  body('walletAddress')
    .notEmpty().withMessage('Wallet address is required')
    .isEthereumAddress().withMessage('Invalid Ethereum address'),
  body('signature')
    .notEmpty().withMessage('Signature is required'),
  validate
];

/**
 * Validation rules for batch creation
 */
const validateBatchCreation = [
  body('batchId')
    .notEmpty().withMessage('Batch ID is required')
    .trim()
    .isLength({ min: 3, max: 50 }).withMessage('Batch ID must be between 3 and 50 characters'),
  body('variety')
    .notEmpty().withMessage('Variety is required')
    .trim(),
  body('quantity')
    .notEmpty().withMessage('Quantity is required')
    .isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  body('location')
    .notEmpty().withMessage('Location is required')
    .trim(),
  body('qualityGrade')
    .notEmpty().withMessage('Quality grade is required')
    .isIn(['A', 'B', 'C']).withMessage('Invalid quality grade'),
  validate
];

/**
 * Validation rules for custody transfer
 */
const validateCustodyTransfer = [
  param('batchId')
    .notEmpty().withMessage('Batch ID is required'),
  body('toAddress')
    .notEmpty().withMessage('Recipient address is required')
    .isEthereumAddress().withMessage('Invalid Ethereum address'),
  body('location')
    .notEmpty().withMessage('Location is required')
    .trim(),
  validate
];

/**
 * Validation rules for quality inspection
 */
const validateQualityInspection = [
  body('inspectionId')
    .notEmpty().withMessage('Inspection ID is required')
    .trim(),
  body('batchId')
    .notEmpty().withMessage('Batch ID is required')
    .trim(),
  body('grade')
    .notEmpty().withMessage('Grade is required')
    .isIn(['A', 'B', 'C', 'Failed']).withMessage('Invalid grade'),
  body('moistureContent')
    .notEmpty().withMessage('Moisture content is required')
    .isInt({ min: 0, max: 10000 }).withMessage('Moisture content must be between 0 and 10000'),
  body('defectsPercentage')
    .notEmpty().withMessage('Defects percentage is required')
    .isInt({ min: 0, max: 10000 }).withMessage('Defects percentage must be between 0 and 10000'),
  validate
];

/**
 * Validation rules for rice conversion
 */
const validateRiceConversion = [
  body('paddyBatchId')
    .notEmpty().withMessage('Paddy batch ID is required')
    .trim(),
  body('riceBatchId')
    .notEmpty().withMessage('Rice batch ID is required')
    .trim(),
  body('riceType')
    .notEmpty().withMessage('Rice type is required')
    .trim(),
  body('quantity')
    .notEmpty().withMessage('Quantity is required')
    .isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  body('qualityGrade')
    .notEmpty().withMessage('Quality grade is required')
    .isIn(['A', 'B', 'C']).withMessage('Invalid quality grade'),
  validate
];

module.exports = {
  validate,
  validateRegistration,
  validateLogin,
  validateBatchCreation,
  validateCustodyTransfer,
  validateQualityInspection,
  validateRiceConversion
};
