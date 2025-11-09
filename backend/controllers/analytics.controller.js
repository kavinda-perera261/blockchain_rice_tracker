const Batch = require('../models/Batch');
const User = require('../models/User');

exports.getOverview = async (req, res, next) => {
  try {
    const totalBatches = await Batch.countDocuments();
    const totalPaddy = await Batch.countDocuments({ batchType: 'paddy' });
    const totalRice = await Batch.countDocuments({ batchType: 'rice' });
    const totalStakeholders = await User.countDocuments({ isApproved: true });

    res.json({
      success: true,
      data: {
        totalBatches,
        totalPaddy,
        totalRice,
        totalStakeholders
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getBatchStats = async (req, res, next) => {
  try {
    const stats = await Batch.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' }
        }
      }
    ]);

    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

exports.getQualityDistribution = async (req, res, next) => {
  try {
    const distribution = await Batch.aggregate([
      {
        $group: {
          _id: '$qualityGrade',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({ success: true, data: distribution });
  } catch (error) {
    next(error);
  }
};

exports.getStakeholderStats = async (req, res, next) => {
  try {
    const stats = await User.aggregate([
      { $match: { isApproved: true } },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

exports.getTimeline = async (req, res, next) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const timeline = await Batch.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ success: true, data: timeline });
  } catch (error) {
    next(error);
  }
};
