// src/utils/testData.js
const Package = require('../models/Package');

const createTestPackage = async () => {
  try {
    const testPackage = await Package.create({
      sender: {
        name: 'Test Expéditeur',
        address: '123 Test Street, Paris',
        phone: '+33123456789',
        email: 'test@expediteur.com'
      },
      recipient: {
        name: 'Test Destinataire',
        address: '456 Test Avenue, Lyon',
        phone: '+33612345678',
        email: 'test@destinataire.com'
      },
      details: {
        weight: 2.5,
        dimensions: {
          length: 30,
          width: 20,
          height: 10
        },
        description: 'Colis de test',
        value: 50,
        precautions: {
          fragile: true,
          signatureRequired: true
        }
      },
      pricing: {
        basePrice: 12.99,
        insuranceFee: 2.50,
        specialHandlingFee: 3.00,
        totalPrice: 18.49
      },
      status: 'in_transit',
      currentLocation: 'Centre de tri Paris',
      estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
    });

    console.log('✅ Colis de test créé:', testPackage.trackingNumber);
    return testPackage;
  } catch (error) {
    console.error('❌ Erreur création colis test:', error);
    throw error;
  }
};

module.exports = { createTestPackage };