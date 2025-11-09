const User = require('../models/User');

exports.getStakeholderDetails = async (req, res, next) => {
  try {
    const user = await User.findOne({ walletAddress: req.params.address.toLowerCase() })
      .select('-nonce');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Stakeholder not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.getAllStakeholders = async (req, res, next) => {
  try {
    const users = await User.find().select('-nonce').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

exports.approveStakeholder = async (req, res, next) => {
  try {
    const user = await User.findOne({ walletAddress: req.params.address.toLowerCase() });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Stakeholder not found' });
    }

    user.isApproved = true;
    await user.save();

    res.json({ success: true, message: 'Stakeholder approved', data: user });
  } catch (error) {
    next(error);
  }
};

exports.revokeStakeholder = async (req, res, next) => {
  try {
    const user = await User.findOne({ walletAddress: req.params.address.toLowerCase() });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Stakeholder not found' });
    }

    user.isApproved = false;
    user.isActive = false;
    await user.save();

    res.json({ success: true, message: 'Stakeholder revoked', data: user });
  } catch (error) {
    next(error);
  }
};

exports.getStakeholdersByRole = async (req, res, next) => {
  try {
    const users = await User.find({ role: req.params.role }).select('-nonce');
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};
