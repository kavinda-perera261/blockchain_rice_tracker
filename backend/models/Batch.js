const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema({
  batchId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  batchType: {
    type: String,
    enum: ['paddy', 'rice'],
    required: true
  },
  // Paddy-specific fields
  farmerAddress: {
    type: String,
    lowercase: true
  },
  variety: {
    type: String,
    trim: true
  },
  harvestDate: {
    type: Date
  },
  // Rice-specific fields
  millerAddress: {
    type: String,
    lowercase: true
  },
  sourcePaddyBatchId: {
    type: String
  },
  riceType: {
    type: String,
    trim: true
  },
  millingDate: {
    type: Date
  },
  // Common fields
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  location: {
    type: String,
    trim: true
  },
  qualityGrade: {
    type: String,
    enum: ['A', 'B', 'C'],
    required: true
  },
  status: {
    type: String,
    enum: ['Harvested', 'Collected', 'Milled', 'Distributed', 'Sold'],
    required: true
  },
  currentCustodian: {
    type: String,
    lowercase: true,
    required: true
  },
  ipfsHash: {
    type: String,
    trim: true
  },
  txHash: {
    type: String,
    trim: true
  },
  blockNumber: {
    type: Number
  },
  convertedToRice: {
    type: Boolean,
    default: false
  },
  convertedRiceBatchId: {
    type: String
  },
  // Cached data for faster queries
  custodyHistory: [{
    from: {
      type: String,
      lowercase: true
    },
    to: {
      type: String,
      lowercase: true,
      required: true
    },
    timestamp: {
      type: Date,
      required: true
    },
    location: String,
    remarks: String,
    txHash: String
  }],
  qualityInspections: [{
    inspectionId: String,
    inspector: String,
    grade: String,
    passed: Boolean,
    timestamp: Date
  }]
}, {
  timestamps: true
});

// Indexes for faster queries
batchSchema.index({ batchId: 1 });
batchSchema.index({ batchType: 1 });
batchSchema.index({ farmerAddress: 1 });
batchSchema.index({ millerAddress: 1 });
batchSchema.index({ currentCustodian: 1 });
batchSchema.index({ status: 1 });
batchSchema.index({ createdAt: -1 });

const Batch = mongoose.model('Batch', batchSchema);

module.exports = Batch;
