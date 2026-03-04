// src/models/LiveTracking.js
const mongoose = require('mongoose');

const liveTrackingSchema = new mongoose.Schema({
  courier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  package: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Package',
    required: true
  },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: String
  },
  batteryLevel: Number,
  timestamp: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Index pour les requêtes de géolocalisation
liveTrackingSchema.index({ location: '2dsphere' });
liveTrackingSchema.index({ courier: 1, timestamp: -1 });

module.exports = mongoose.model('LiveTracking', liveTrackingSchema);