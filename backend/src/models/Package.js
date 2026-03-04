// src/models/Package.js
const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  trackingNumber: {
    type: String,
    unique: true,
    uppercase: true
  },
  sender: {
    name: {
      type: String,
      required: [true, 'Le nom de l\'expéditeur est requis']
    },
    address: {
      type: String,
      required: [true, 'L\'adresse de l\'expéditeur est requise']
    },
    phone: String,
    email: String
  },
  recipient: {
    name: {
      type: String,
      required: [true, 'Le nom du destinataire est requis']
    },
    address: {
      type: String,
      required: [true, 'L\'adresse du destinataire est requise']
    },
    phone: String,
    email: String
  },
  details: {
    weight: {
      type: Number,
      required: [true, 'Le poids est requis']
    },
    dimensions: {
      length: { type: Number, required: true },
      width: { type: Number, required: true },
      height: { type: Number, required: true }
    },
    description: String,
    value: {
      type: Number,
      required: [true, 'La valeur est requise']
    },
    precautions: {
      fragile: { type: Boolean, default: false },
      temperatureSensitive: { type: Boolean, default: false },
      signatureRequired: { type: Boolean, default: false },
      insurance: { type: Boolean, default: false }
    }
  },
  pricing: {
    basePrice: {
      type: Number,
      required: [true, 'Le prix de base est requis']
    },
    insuranceFee: { type: Number, default: 0 },
    specialHandlingFee: { type: Number, default: 0 },
    totalPrice: {
      type: Number,
      required: [true, 'Le prix total est requis']
    }
  },
  status: {
    type: String,
    enum: ['pending', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'returned'],
    default: 'pending'
  },
  currentLocation: {
    type: String,
    default: 'Entrepôt principal'
  },
  estimatedDelivery: Date,
  actualDelivery: Date,
  assignedCourier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: String,
  barcode: String,
  qrCode: String,
  isEditable: {
    type: Boolean,
    default: true
  },
  receivedBy: String,
  receivedAt: Date
}, {
  timestamps: true
});

// SUPPRIME le middleware pre-save problématique
// Garde seulement la méthode statique pour générer le tracking number
packageSchema.statics.generateTrackingNumber = async function() {
  let isUnique = false;
  let newTrackingNumber;
  
  while (!isUnique) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    newTrackingNumber = 'TRK';
    for (let i = 0; i < 9; i++) {
      newTrackingNumber += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    const existingPackage = await this.findOne({ trackingNumber: newTrackingNumber });
    if (!existingPackage) {
      isUnique = true;
    }
  }
  
  return newTrackingNumber;
};



module.exports = mongoose.model('Package', packageSchema);