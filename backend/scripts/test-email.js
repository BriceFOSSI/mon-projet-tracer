require('dotenv').config();
const emailService = require('../src/utils/emailService');

async function testEmail() {
  console.log('🧪 Test de configuration email...\n');
  
  console.log('📋 Configuration:');
  console.log('   GMAIL_USER:', process.env.GMAIL_USER || 'Non défini');
  console.log('   GMAIL_PASSWORD:', process.env.GMAIL_PASSWORD ? 'Défini (longueur: ' + process.env.GMAIL_PASSWORD.length + ')' : 'Non défini');
  
  console.log('\n📤 Test d\'envoi d\'email...');
  
  const testPackage = {
    _id: 'test123',
    trackingNumber: 'TRK123456789',
    sender: {
      email: 'brondonnjotsa@gmail.com',
      name: 'Expéditeur Test'
    },
    recipient: {
      email: 'recipient@test.com',
      name: 'Destinataire Test',
      address: '123 Rue Test, Paris'
    },
    details: {
      description: 'Paquet de test'
    },
    assignedCourier: {
      firstName: 'Jean',
      lastName: 'Dupont'
    }
  };
  
  await emailService.sendPackageStatusUpdate(testPackage, 'pending', 'in_transit');
  
  console.log('\n✅ Test terminé.');
}

testEmail().catch(console.error);