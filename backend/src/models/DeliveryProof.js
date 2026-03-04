// src/models/DeliveryProof.js
const mongoose = require('mongoose');

const deliveryProofSchema = new mongoose.Schema({
  package: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Package',
    required: true
  },
  courier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  photos: [{
    url: String,
    timestamp: Date,
    description: String
  }],
  recipientSignature: {
    name: String,
    signature: String, // Base64 ou URL
    timestamp: Date
  },
  notes: String,
  deliveryTime: {
    type: Date,
    required: true
  },
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('DeliveryProof', deliveryProofSchema);