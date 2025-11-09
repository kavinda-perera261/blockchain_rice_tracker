const express = require('express');
const router = express.Router();
const qualityController = require('../controllers/quality.controller');
const { verifyToken, checkRole, checkApproved } = require('../middleware/auth');
const { validateQualityInspection } = require('../middleware/validation');

/**
 * @route   POST /api/quality/inspect
 * @desc    Add quality inspection
 * @access  Private (Inspector/Miller only)
 */
router.post(
  '/inspect',
  verifyToken,
  checkApproved,
  validateQualityInspection,
  qualityController.addInspection
);

/**
 * @route   POST /api/quality/certification
 * @desc    Add certification
 * @access  Private (Inspector/Miller only)
 */
router.post(
  '/certification',
  verifyToken,
  checkApproved,
  qualityController.addCertification
);

/**
 * @route   POST /api/quality/certification/link
 * @desc    Link certification to batch
 * @access  Private (Inspector/Miller only)
 */
router.post(
  '/certification/link',
  verifyToken,
  checkApproved,
  qualityController.linkCertification
);

/**
 * @route   GET /api/quality/batch/:batchId
 * @desc    Get all inspections for a batch
 * @access  Public
 */
router.get('/batch/:batchId', qualityController.getBatchInspections);

/**
 * @route   GET /api/quality/inspection/:inspectionId
 * @desc    Get inspection details
 * @access  Public
 */
router.get('/inspection/:inspectionId', qualityController.getInspectionDetails);

/**
 * @route   GET /api/quality/certification/:batchId
 * @desc    Get certifications for a batch
 * @access  Public
 */
router.get('/certification/:batchId', qualityController.getBatchCertifications);

/**
 * @route   PUT /api/quality/inspector/:address/authorize
 * @desc    Authorize quality inspector
 * @access  Private (Admin only)
 */
router.put(
  '/inspector/:address/authorize',
  verifyToken,
  checkRole('admin'),
  qualityController.authorizeInspector
);

module.exports = router;
