const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batch.controller');
const { verifyToken, checkRole, checkApproved } = require('../middleware/auth');
const {
  validateBatchCreation,
  validateCustodyTransfer,
  validateRiceConversion
} = require('../middleware/validation');

/**
 * @route   POST /api/batches/paddy
 * @desc    Create new paddy batch
 * @access  Private (Farmer only)
 */
router.post(
  '/paddy',
  verifyToken,
  checkApproved,
  checkRole('farmer'),
  validateBatchCreation,
  batchController.createPaddyBatch
);

/**
 * @route   POST /api/batches/rice
 * @desc    Convert paddy to rice batch
 * @access  Private (Miller only)
 */
router.post(
  '/rice',
  verifyToken,
  checkApproved,
  checkRole('miller'),
  validateRiceConversion,
  batchController.convertToRice
);

/**
 * @route   GET /api/batches/:batchId
 * @desc    Get batch details
 * @access  Public
 */
router.get('/:batchId', batchController.getBatchDetails);

/**
 * @route   GET /api/batches/:batchId/history
 * @desc    Get batch custody history
 * @access  Public
 */
router.get('/:batchId/history', batchController.getBatchHistory);

/**
 * @route   PUT /api/batches/:batchId/transfer
 * @desc    Transfer batch custody
 * @access  Private
 */
router.put(
  '/:batchId/transfer',
  verifyToken,
  checkApproved,
  validateCustodyTransfer,
  batchController.transferCustody
);

/**
 * @route   PUT /api/batches/:batchId/status
 * @desc    Update batch status
 * @access  Private
 */
router.put(
  '/:batchId/status',
  verifyToken,
  checkApproved,
  batchController.updateBatchStatus
);

/**
 * @route   GET /api/batches
 * @desc    Get all batches with filters
 * @access  Public
 */
router.get('/', batchController.getAllBatches);

/**
 * @route   GET /api/batches/user/:walletAddress
 * @desc    Get batches by user (custodian)
 * @access  Public
 */
router.get('/user/:walletAddress', batchController.getBatchesByUser);

module.exports = router;
