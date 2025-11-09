const Batch = require('../models/Batch');

exports.createPaddyBatch = async (req, res, next) => {
  try {
    const { batchId, variety, quantity, location, harvestDate, qualityGrade, ipfsHash } = req.body;

    const batch = new Batch({
      batchId,
      batchType: 'paddy',
      farmerAddress: req.walletAddress,
      variety,
      quantity,
      location,
      harvestDate: harvestDate || new Date(),
      qualityGrade,
      status: 'Harvested',
      currentCustodian: req.walletAddress,
      ipfsHash,
      custodyHistory: [{
        to: req.walletAddress,
        timestamp: new Date(),
        location,
        remarks: 'Initial harvest'
      }]
    });

    await batch.save();

    res.status(201).json({
      success: true,
      message: 'Paddy batch created successfully',
      data: batch
    });
  } catch (error) {
    next(error);
  }
};

exports.convertToRice = async (req, res, next) => {
  try {
    const { paddyBatchId, riceBatchId, riceType, quantity, qualityGrade, ipfsHash } = req.body;

    const paddyBatch = await Batch.findOne({ batchId: paddyBatchId });
    if (!paddyBatch) {
      return res.status(404).json({ success: false, message: 'Paddy batch not found' });
    }

    const riceBatch = new Batch({
      batchId: riceBatchId,
      batchType: 'rice',
      millerAddress: req.walletAddress,
      sourcePaddyBatchId: paddyBatchId,
      riceType,
      quantity,
      millingDate: new Date(),
      qualityGrade,
      status: 'Milled',
      currentCustodian: req.walletAddress,
      ipfsHash,
      custodyHistory: [{
        to: req.walletAddress,
        timestamp: new Date(),
        location: paddyBatch.location,
        remarks: 'Milled from paddy'
      }]
    });

    paddyBatch.convertedToRice = true;
    paddyBatch.convertedRiceBatchId = riceBatchId;
    await paddyBatch.save();
    await riceBatch.save();

    res.status(201).json({ success: true, data: riceBatch });
  } catch (error) {
    next(error);
  }
};

exports.getBatchDetails = async (req, res, next) => {
  try {
    const batch = await Batch.findOne({ batchId: req.params.batchId });
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }
    res.json({ success: true, data: batch });
  } catch (error) {
    next(error);
  }
};

exports.getBatchHistory = async (req, res, next) => {
  try {
    const batch = await Batch.findOne({ batchId: req.params.batchId });
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }
    res.json({ success: true, data: batch.custodyHistory });
  } catch (error) {
    next(error);
  }
};

exports.transferCustody = async (req, res, next) => {
  try {
    const { toAddress, location, remarks } = req.body;
    const batch = await Batch.findOne({ batchId: req.params.batchId });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    batch.currentCustodian = toAddress.toLowerCase();
    batch.custodyHistory.push({
      from: req.walletAddress,
      to: toAddress.toLowerCase(),
      timestamp: new Date(),
      location,
      remarks
    });

    await batch.save();
    res.json({ success: true, message: 'Custody transferred', data: batch });
  } catch (error) {
    next(error);
  }
};

exports.updateBatchStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const batch = await Batch.findOne({ batchId: req.params.batchId });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    batch.status = status;
    await batch.save();
    res.json({ success: true, data: batch });
  } catch (error) {
    next(error);
  }
};

exports.getAllBatches = async (req, res, next) => {
  try {
    const { type, status, limit = 50, skip = 0 } = req.query;
    const filter = {};
    if (type) filter.batchType = type;
    if (status) filter.status = status;

    const batches = await Batch.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Batch.countDocuments(filter);

    res.json({ success: true, data: batches, total });
  } catch (error) {
    next(error);
  }
};

exports.getBatchesByUser = async (req, res, next) => {
  try {
    const { walletAddress } = req.params;
    const batches = await Batch.find({
      $or: [
        { currentCustodian: walletAddress.toLowerCase() },
        { farmerAddress: walletAddress.toLowerCase() },
        { millerAddress: walletAddress.toLowerCase() }
      ]
    }).sort({ createdAt: -1 });

    res.json({ success: true, data: batches });
  } catch (error) {
    next(error);
  }
};
