// src/models/TrackingHistory.js
const mongoose = require('mongoose');

const trackingHistorySchema = new mongoose.Schema({
  package: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Package',
    required: true
  },
  status: {
    type: String,
    required: true,
    enum: ['created', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled']
  },
  location: {
    type: String,
    required: true
  },
  description: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('TrackingHistory', trackingHistorySchema);