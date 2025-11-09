const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');

/**
 * @route   GET /api/analytics/overview
 * @desc    Get supply chain overview statistics
 * @access  Public
 */
router.get('/overview', analyticsController.getOverview);

/**
 * @route   GET /api/analytics/batches/stats
 * @desc    Get batch statistics
 * @access  Public
 */
router.get('/batches/stats', analyticsController.getBatchStats);

/**
 * @route   GET /api/analytics/quality/distribution
 * @desc    Get quality grade distribution
 * @access  Public
 */
router.get('/quality/distribution', analyticsController.getQualityDistribution);

/**
 * @route   GET /api/analytics/stakeholders/stats
 * @desc    Get stakeholder statistics
 * @access  Public
 */
router.get('/stakeholders/stats', analyticsController.getStakeholderStats);

/**
 * @route   GET /api/analytics/timeline
 * @desc    Get batch creation timeline
 * @access  Public
 */
router.get('/timeline', analyticsController.getTimeline);

module.exports = router;
