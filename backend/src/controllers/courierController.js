// src/controllers/courierController.js

const EmailService = require('../utils/emailService');

const asyncHandler = require('../utils/asyncHandler');
const Package = require('../models/Package');
const LiveTracking = require('../models/LiveTracking');
const DeliveryProof = require('../models/DeliveryProof');
const TrackingHistory = require('../models/TrackingHistory');

// @desc    Get today's stats for courier
// @route   GET /api/courier/stats/today
// @access  Private/Courier
const getTodayStats = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const deliveriesToday = await Package.countDocuments({
    assignedCourier: req.user._id,
    status: 'out_for_delivery',
    updatedAt: { $gte: today, $lt: tomorrow }
  });

  const completedToday = await Package.countDocuments({
    assignedCourier: req.user._id,
    status: 'delivered',
    updatedAt: { $gte: today, $lt: tomorrow }
  });

  const inProgress = await Package.countDocuments({
    assignedCourier: req.user._id,
    status: 'out_for_delivery'
  });

  // Calculer le taux de réussite (simplifié)
  const totalAssigned = await Package.countDocuments({
    assignedCourier: req.user._id,
    status: { $in: ['delivered', 'out_for_delivery', 'cancelled'] }
  });

  const successRate = totalAssigned > 0 
    ? Math.round((completedToday / totalAssigned) * 100)
    : 0;

  res.json({
    success: true,
    data: {
      deliveriesToday,
      completedToday,
      inProgress,
      successRate
    }
  });
});

// @desc    Get current deliveries for courier
// @route   GET /api/courier/deliveries/current
// @access  Private/Courier
const getCurrentDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await Package.find({
    assignedCourier: req.user._id,
    status: { $in: ['out_for_delivery', 'in_transit'] }
  }).sort({ estimatedDelivery: 1 });

  res.json({
    success: true,
    data: deliveries
  });
});

// @desc    Start a delivery
// @route   POST /api/courier/packages/:id/start
// @access  Private/Courier

// Dans startDelivery
const startDelivery = asyncHandler(async (req, res) => {
  const package = await Package.findOne({
    _id: req.params.id,
    assignedCourier: req.user._id
  });

  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé ou non assigné'
    });
  }

  const oldStatus = package.status;

  if (oldStatus !== 'in_transit') {
    return res.status(400).json({
      success: false,
      message: 'Le colis n\'est pas prêt pour la livraison'
    });
  }

  // Mettre à jour le statut
  package.status = 'out_for_delivery';
  package.currentLocation = 'En livraison';
  await package.save();

  // Créer l'historique
  await TrackingHistory.create({
    package: package._id,
    status: 'out_for_delivery',
    location: 'En livraison',
    description: 'Livraison commencée par le livreur'
  });

  // Envoyer l'email de mise à jour
  try {
    await emailService.sendStatusUpdateEmail(package, oldStatus, 'out_for_delivery');
  } catch (error) {
    console.error('Erreur lors de l\'envoi de l\'email:', error);
  }

  res.json({
    success: true,
    message: 'Livraison commencée',
    data: package
  });
});

// @desc    Complete a delivery with proof
// @route   POST /api/courier/packages/:id/complete
// @access  Private/Courier
const completeDelivery = asyncHandler(async (req, res) => {
  const { photos, notes, signature, location } = req.body;

  const package = await Package.findOne({
    _id: req.params.id,
    assignedCourier: req.user._id
  });

  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé ou non assigné'
    });
  }

  const oldStatus = package.status;

  if (oldStatus !== 'out_for_delivery') {
    return res.status(400).json({
      success: false,
      message: 'Le colis n\'est pas en cours de livraison'
    });
  }

  // Créer la preuve de livraison
  const deliveryProof = await DeliveryProof.create({
    package: package._id,
    courier: req.user._id,
    photos: photos || [],
    notes,
    recipientSignature: signature,
    deliveryTime: new Date(),
    location
  });

  // Mettre à jour le colis
  package.status = 'delivered';
  package.actualDelivery = new Date();
  package.currentLocation = 'Livré';
  package.isEditable = false;
  await package.save();

  // Créer l'historique
  await TrackingHistory.create({
    package: package._id,
    status: 'delivered',
    location: 'Livré',
    description: 'Colis livré avec succès'
  });

  // Arrêter le tracking en direct
  await LiveTracking.updateMany(
    { package: package._id, courier: req.user._id },
    { status: 'completed' }
  );

  // Envoyer les emails
  try {
    // Email de mise à jour de statut
    await emailService.sendStatusUpdateEmail(package, oldStatus, 'delivered');
    
    // Email spécial pour livraison complète
    await emailService.sendDeliveryCompletedEmail(package, deliveryProof);
  } catch (error) {
    console.error('Erreur lors de l\'envoi de l\'email:', error);
  }

  res.json({
    success: true,
    message: 'Livraison terminée avec succès',
    data: {
      package,
      proof: deliveryProof
    }
  });
});

// @desc    Update courier location
// @route   POST /api/courier/location
// @access  Private/Courier
const updateLocation = asyncHandler(async (req, res) => {
  const { latitude, longitude, packageId, batteryLevel } = req.body;

  // Enregistrer la localisation
  const tracking = await LiveTracking.create({
    courier: req.user._id,
    package: packageId,
    location: {
      latitude,
      longitude,
      address: '' // Peut être géocodé plus tard
    },
    batteryLevel,
    status: 'active'
  });

  res.json({
    success: true,
    message: 'Localisation mise à jour',
    data: tracking
  });
});

// @desc    Get delivery history
// @route   GET /api/courier/deliveries/history
// @access  Private/Courier
const getDeliveryHistory = asyncHandler(async (req, res) => {
  const { period = 'month', status, filter = 'all' } = req.query;
  
  let dateFilter = {};
  const now = new Date();
  
  switch (period) {
    case 'today':
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      dateFilter = { 
        updatedAt: { $gte: startOfToday } 
      };
      break;
    case 'week':
      dateFilter = { 
        updatedAt: { 
          $gte: new Date(now.setDate(now.getDate() - 7)) 
        } 
      };
      break;
    case 'month':
      dateFilter = { 
        updatedAt: { 
          $gte: new Date(now.setMonth(now.getMonth() - 1)) 
        } 
      };
      break;
    case 'quarter':
      dateFilter = { 
        updatedAt: { 
          $gte: new Date(now.setMonth(now.getMonth() - 3)) 
        } 
      };
      break;
    case 'year':
      dateFilter = { 
        updatedAt: { 
          $gte: new Date(now.setFullYear(now.getFullYear() - 1)) 
        } 
      };
      break;
    // 'all' - pas de filtre de date
  }

  console.log('User ID:', req.user._id);

  // Construire la requête de base
  const query = {
    assignedCourier: req.user._id,
    ...dateFilter
  };

  // Gérer les différents types de filtres
  if (filter === 'today') {
    // Pour "aujourd'hui", on veut tous les colis assignés au livreur
    // sans restriction de statut
  } else if (status && status !== 'all') {
    // Filtre par statut spécifique
    query.status = status;
  } else {
    // Par défaut, inclure tous les statuts sauf peut-être 'pending' si non assigné
    query.status = { $in: ['in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'returned'] };
  }

  console.log('Query:', query);

  const deliveries = await Package.find(query)
    .sort({ updatedAt: -1 })
    .populate('assignedCourier', 'firstName lastName');

  console.log('Found deliveries:', deliveries.length);

  res.json({
    success: true,
    data: deliveries
  });
});

// @desc    Get active deliveries
// @route   GET /api/courier/deliveries/active
// @access  Private/Courier
const getActiveDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await Package.find({
    assignedCourier: req.user._id,
    status: 'out_for_delivery'
  }).sort({ estimatedDelivery: 1 });

  res.json({
    success: true,
    data: deliveries
  });
});

// @desc    Scan a package by tracking number
// @route   POST /api/courier/packages/scan
// @access  Private/Courier
const scanPackage = asyncHandler(async (req, res) => {
  const { trackingNumber } = req.body;

  if (!trackingNumber) {
    return res.status(400).json({
      success: false,
      message: 'Numéro de suivi requis'
    });
  }

  // Chercher le colis par tracking number
  const package = await Package.findOne({ 
    trackingNumber: trackingNumber.toUpperCase() 
  }).populate('assignedCourier', 'firstName lastName');

  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé'
    });
  }

  // Vérifier si le colis est disponible
  if (package.status !== 'pending' && package.status !== 'in_transit') {
    return res.status(400).json({
      success: false,
      message: `Ce colis est déjà ${getStatusText(package.status)}`
    });
  }

  res.json({
    success: true,
    message: 'Colis trouvé',
    data: package
  });
});

// @desc    Assign package to courier
// @route   POST /api/courier/packages/:id/assign
// @access  Private/Courier
const assignPackage = asyncHandler(async (req, res) => {
  const package = await Package.findById(req.params.id);

  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé'
    });
  }

  const oldStatus = package.status;

  // Vérifier si le colis peut être assigné
  if (oldStatus !== 'pending' && oldStatus !== 'in_transit') {
    return res.status(400).json({
      success: false,
      message: 'Ce colis ne peut pas être assigné'
    });
  }

  // Assigner le colis au livreur
  package.assignedCourier = req.user._id;
  package.status = 'in_transit';
  package.currentLocation = 'Pris en charge par le livreur';
  await package.save();

  // Créer l'historique
  await TrackingHistory.create({
    package: package._id,
    status: 'in_transit',
    location: package.currentLocation,
    description: `Colis scanné et assigné à ${req.user.firstName} ${req.user.lastName}`
  });

  // Envoyer l'email de mise à jour
  try {
    await emailService.sendStatusUpdateEmail(package, oldStatus, 'in_transit');
  } catch (error) {
    console.error('Erreur lors de l\'envoi de l\'email:', error);
  }

  res.json({
    success: true,
    message: 'Colis assigné avec succès',
    data: package
  });
});

// @desc    Get available packages for courier
// @route   GET /api/courier/packages/available
// @access  Private/Courier
const getAvailablePackages = asyncHandler(async (req, res) => {
  const packages = await Package.find({
    status: 'pending',
    assignedCourier: { $exists: false }
  }).limit(10);

  res.json({
    success: true,
    data: packages
  });
});

// Helper function
const getStatusText = (status) => {
  const statusMap = {
    pending: 'en attente',
    in_transit: 'en transit',
    out_for_delivery: 'en livraison',
    delivered: 'livré',
    cancelled: 'annulé'
  };
  return statusMap[status] || status;
};

module.exports = {
  getTodayStats,
  getCurrentDeliveries,
  startDelivery,
  completeDelivery,
  updateLocation,
  getDeliveryHistory,
  getActiveDeliveries,
  scanPackage,
  assignPackage,
  getAvailablePackages
};