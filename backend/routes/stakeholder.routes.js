const express = require('express');
const router = express.Router();
const stakeholderController = require('../controllers/stakeholder.controller');
const { verifyToken, checkRole } = require('../middleware/auth');

/**
 * @route   GET /api/stakeholders/:address
 * @desc    Get stakeholder details
 * @access  Public
 */
router.get('/:address', stakeholderController.getStakeholderDetails);

/**
 * @route   GET /api/stakeholders
 * @desc    Get all stakeholders
 * @access  Public
 */
router.get('/', stakeholderController.getAllStakeholders);

/**
 * @route   PUT /api/stakeholders/:address/approve
 * @desc    Approve stakeholder registration
 * @access  Private (Admin only)
 */
router.put(
  '/:address/approve',
  verifyToken,
  checkRole('admin'),
  stakeholderController.approveStakeholder
);

/**
 * @route   PUT /api/stakeholders/:address/revoke
 * @desc    Revoke stakeholder approval
 * @access  Private (Admin only)
 */
router.put(
  '/:address/revoke',
  verifyToken,
  checkRole('admin'),
  stakeholderController.revokeStakeholder
);

/**
 * @route   GET /api/stakeholders/role/:role
 * @desc    Get stakeholders by role
 * @access  Public
 */
router.get('/role/:role', stakeholderController.getStakeholdersByRole);

module.exports = router;
