// src/services/initService.js
const User = require('../models/User');
const Package = require('../models/Package');
const TrackingHistory = require('../models/TrackingHistory');
const DeliveryProof = require('../models/DeliveryProof');
const LiveTracking = require('../models/LiveTracking');
const { defaultUsers, defaultPackages } = require('../data/defaultData');

class InitService {
  static async initializeDefaultData() {
    try {
      console.log('🔍 Vérification des données par défaut...');
      
      const userCount = await User.countDocuments();
      console.log(`📊 Nombre d'utilisateurs existants: ${userCount}`);
      
      if (userCount === 0) {
        console.log('👥 Création des utilisateurs par défaut...');
        await this.createDefaultUsers();
        
        console.log('📦 Création des colis par défaut...');
        await this.createDefaultPackages();
        
        console.log('✅ Données par défaut créées avec succès!');
      } else {
        console.log('ℹ️  Des utilisateurs existent déjà, vérification des colis...');
        const packageCount = await Package.countDocuments();
        console.log(`📦 Nombre de colis existants: ${packageCount}`);
        
        if (packageCount === 0) {
          console.log('📦 Création des colis manquants...');
          await this.createDefaultPackages();
        }
      }
      
      return true;
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation:', error);
      return false;
    }
  }

  static async createDefaultUsers() {
    for (const userData of defaultUsers) {
      const existingUser = await User.findOne({ email: userData.email });
      
      if (!existingUser) {
        const hashedPassword = await User.hashPassword(userData.password);
        
        await User.create({
          ...userData,
          password: hashedPassword
        });
        
        console.log(`✅ Utilisateur créé: ${userData.email}`);
      } else {
        console.log(`ℹ️  Utilisateur existe déjà: ${userData.email}`);
      }
    }
  }

  static async createDefaultPackages() {
    console.log('🔄 Début de la création des colis par défaut...');
    
    try {
      // Récupérer les livreurs
      const couriers = await User.find({ role: 'courier' });
      console.log(`👤 ${couriers.length} livreurs trouvés`);

      let createdCount = 0;
      
      for (const packageData of defaultPackages) {
        // Générer un numéro de suivi unique
        const trackingNumber = await Package.generateTrackingNumber();

        // Calculer le prix total
        const totalPrice = packageData.pricing.basePrice + 
                         packageData.pricing.insuranceFee + 
                         packageData.pricing.specialHandlingFee;

        // Déterminer si editable
        const isEditable = !(['delivered', 'cancelled', 'returned'].includes(packageData.status));

        // Assigner un livreur aléatoire pour certains colis
        let assignedCourier = null;
        if (packageData.status !== 'pending' && couriers.length > 0 && Math.random() > 0.3) {
          assignedCourier = couriers[Math.floor(Math.random() * couriers.length)]._id;
        }

        // Créer le colis
        const newPackage = await Package.create({
          ...packageData,
          trackingNumber,
          assignedCourier,
          pricing: {
            ...packageData.pricing,
            totalPrice
          },
          barcode: trackingNumber,
          qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${trackingNumber}`,
          isEditable,
          createdAt: packageData.createdAt,
          updatedAt: packageData.updatedAt
        });

        console.log(`✅ Colis créé: ${newPackage.trackingNumber} - ${newPackage.recipient.name} (${newPackage.status})`);
        
        // Créer l'historique de tracking réaliste
        await this.createRealisticTrackingHistory(newPackage);
        
        // Créer des preuves de livraison pour les colis livrés
        if (newPackage.status === 'delivered' && assignedCourier) {
          await this.createDeliveryProof(newPackage, assignedCourier);
        }

        // Créer des données de tracking en temps réel pour les colis en livraison
        if (newPackage.status === 'out_for_delivery' && assignedCourier) {
          await this.createLiveTrackingData(newPackage, assignedCourier);
        }
        
        createdCount++;
      }
      
      console.log(`🎉 ${createdCount} colis créés avec succès!`);
      
    } catch (error) {
      console.error('❌ Erreur lors de la création des colis:', error);
      throw error;
    }
  }

  static async createRealisticTrackingHistory(packageObj) {
    const historyEvents = [];
    const now = new Date();
    
    // Événement de création
    historyEvents.push({
      package: packageObj._id,
      status: 'created',
      location: 'Système TrackMyParcel',
      description: 'Colis enregistré dans le système',
      timestamp: packageObj.createdAt
    });

    // Événements selon le statut
    switch (packageObj.status) {
      case 'in_transit':
        historyEvents.push({
          package: packageObj._id,
          status: 'in_transit',
          location: packageObj.currentLocation,
          description: 'Colis pris en charge par le transporteur',
          timestamp: new Date(packageObj.createdAt.getTime() + 2 * 60 * 60 * 1000)
        });
        break;
        
      case 'out_for_delivery':
        historyEvents.push({
          package: packageObj._id,
          status: 'in_transit',
          location: `Centre de tri ${packageObj.sender.address.split(',')[1].trim()}`,
          description: 'Colis en transit vers le centre de distribution',
          timestamp: new Date(packageObj.createdAt.getTime() + 4 * 60 * 60 * 1000)
        });
        
        historyEvents.push({
          package: packageObj._id,
          status: 'out_for_delivery',
          location: packageObj.currentLocation,
          description: 'Colis chargé dans le véhicule de livraison',
          timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
        });
        break;
        
      case 'delivered':
        historyEvents.push({
          package: packageObj._id,
          status: 'in_transit',
          location: `Centre de tri ${packageObj.sender.address.split(',')[1].trim()}`,
          description: 'Colis en transit',
          timestamp: new Date(packageObj.createdAt.getTime() + 6 * 60 * 60 * 1000)
        });
        
        historyEvents.push({
          package: packageObj._id,
          status: 'out_for_delivery',
          location: `Secteur ${packageObj.recipient.address.split(',')[1].trim()}`,
          description: 'Colis en cours de livraison',
          timestamp: new Date(packageObj.actualDelivery.getTime() - 3 * 60 * 60 * 1000)
        });
        
        historyEvents.push({
          package: packageObj._id,
          status: 'delivered',
          location: packageObj.currentLocation,
          description: 'Colis livré avec succès',
          timestamp: packageObj.actualDelivery
        });
        break;
    }

    // Créer les événements d'historique
    for (const event of historyEvents) {
      await TrackingHistory.create(event);
    }
  }

  static async createDeliveryProof(packageObj, courierId) {
    try {
      const proof = await DeliveryProof.create({
        package: packageObj._id,
        courier: courierId,
        photos: [{
          url: 'https://images.unsplash.com/photo-1565689228866-1f6b9c8ba1d1?w=400',
          timestamp: packageObj.actualDelivery,
          description: 'Colis déposé à la porte'
        }],
        recipientSignature: {
          name: packageObj.recipient.name,
          signature: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjEwMCI+PHBhdGggZD0iTTEwLDUwIEMzMCwzMCA3MCw3MCA5MCw0MCBDMTEwLDEwIDEzMCw5MCAxNTAsNjAgQzE3MCwzMCAxODAsNzAgMTkwLDUwIiBzdHJva2U9IiMzMzMiIHN0cm9rZS13aWR0aD0iMiIgZmlsbD0ibm9uZSIvPjwvc3ZnPg==',
          timestamp: packageObj.actualDelivery
        },
        notes: 'Livraison effectuée avec succès',
        deliveryTime: packageObj.actualDelivery,
        location: {
          latitude: 45.5017 + (Math.random() - 0.5) * 0.1,
          longitude: -73.5673 + (Math.random() - 0.5) * 0.1,
          address: packageObj.recipient.address
        }
      });

      console.log(`📸 Preuve de livraison créée pour: ${packageObj.trackingNumber}`);
    } catch (error) {
      console.error('❌ Erreur création preuve:', error);
    }
  }

  static async createLiveTrackingData(packageObj, courierId) {
    try {
      // Générer des positions GPS réalistes entre l'expéditeur et le destinataire
      const trackingData = await LiveTracking.create({
        courier: courierId,
        package: packageObj._id,
        location: {
          latitude: 45.5017 + (Math.random() - 0.5) * 0.05,
          longitude: -73.5673 + (Math.random() - 0.5) * 0.05,
          address: `En route vers ${packageObj.recipient.address.split(',')[0]}`
        },
        batteryLevel: Math.floor(Math.random() * 30) + 70, // 70-100%
        timestamp: new Date(),
        status: 'active'
      });

      console.log(`📍 Tracking live créé pour: ${packageObj.trackingNumber}`);
    } catch (error) {
      console.error('❌ Erreur création tracking:', error);
    }
  }

  static async resetData() {
    try {
      console.log('🔄 Réinitialisation complète des données...');
      
      await DeliveryProof.deleteMany({});
      await LiveTracking.deleteMany({});
      await TrackingHistory.deleteMany({});
      await Package.deleteMany({});
      await User.deleteMany({});
      
      console.log('✅ Toutes les données réinitialisées');
      await this.initializeDefaultData();
      
      console.log('🎉 Base de données réinitialisée avec de nouvelles données réalistes!');
      
    } catch (error) {
      console.error('❌ Erreur lors de la réinitialisation:', error);
    }
  }
}

module.exports = InitService;