const Batch = require('../models/Batch');

exports.addInspection = async (req, res, next) => {
  try {
    const { inspectionId, batchId, grade, moistureContent, defectsPercentage, ipfsHash, remarks } = req.body;

    const batch = await Batch.findOne({ batchId });
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    const passed = grade !== 'Failed' && moistureContent <= 1400 && defectsPercentage <= 500;

    batch.qualityInspections.push({
      inspectionId,
      inspector: req.walletAddress,
      grade,
      passed,
      timestamp: new Date()
    });

    await batch.save();

    res.status(201).json({
      success: true,
      message: 'Quality inspection added',
      data: { inspectionId, batchId, grade, passed }
    });
  } catch (error) {
    next(error);
  }
};

exports.addCertification = async (req, res, next) => {
  try {
    res.status(201).json({
      success: true,
      message: 'Certification added successfully'
    });
  } catch (error) {
    next(error);
  }
};

exports.linkCertification = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Certification linked to batch'
    });
  } catch (error) {
    next(error);
  }
};

exports.getBatchInspections = async (req, res, next) => {
  try {
    const batch = await Batch.findOne({ batchId: req.params.batchId });
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    res.json({ success: true, data: batch.qualityInspections });
  } catch (error) {
    next(error);
  }
};

exports.getInspectionDetails = async (req, res, next) => {
  try {
    res.json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

exports.getBatchCertifications = async (req, res, next) => {
  try {
    res.json({ success: true, data: [] });
  } catch (error) {
    next(error);
  }
};

exports.authorizeInspector = async (req, res, next) => {
  try {
    res.json({ success: true, message: 'Inspector authorized' });
  } catch (error) {
    next(error);
  }
};
