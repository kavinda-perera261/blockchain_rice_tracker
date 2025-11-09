const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['farmer', 'collector', 'miller', 'wholesaler', 'retailer', 'admin'],
    required: true
  },
  location: {
    type: String,
    trim: true
  },
  contactDetails: {
    phone: String,
    address: String
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  nonce: {
    type: String,
    default: () => Math.floor(Math.random() * 1000000).toString()
  },
  profileImage: {
    type: String
  },
  metadata: {
    type: Map,
    of: String
  }
}, {
  timestamps: true
});

// Index for faster queries
userSchema.index({ walletAddress: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isApproved: 1 });

// Method to generate new nonce for authentication
userSchema.methods.generateNonce = function() {
  this.nonce = Math.floor(Math.random() * 1000000).toString();
  return this.nonce;
};

// Virtual for user's full profile
userSchema.virtual('profile').get(function() {
  return {
    walletAddress: this.walletAddress,
    name: this.name,
    email: this.email,
    role: this.role,
    location: this.location,
    contactDetails: this.contactDetails,
    isApproved: this.isApproved,
    isActive: this.isActive
  };
});

const User = mongoose.model('User', userSchema);

module.exports = User;
