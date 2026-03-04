// src/controllers/packageController.js
const asyncHandler = require('../utils/asyncHandler');
const Package = require('../models/Package');
const TrackingHistory = require('../models/TrackingHistory');

const EmailService = require('../utils/emailService');
// @desc    Create a new package
// @route   POST /api/packages
// @access  Private/Admin
const createPackage = asyncHandler(async (req, res) => {
  console.log('📦 Données reçues pour création:', req.body);

      let trackingNumber;
  let isUnique = false;
  
  while (!isUnique) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    trackingNumber = 'TRK';
    for (let i = 0; i < 9; i++) {
      trackingNumber += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    const existingPackage = await Package.findOne({ trackingNumber });
    if (!existingPackage) {
      isUnique = true;
    }
  }

    const packageData = {
    ...req.body,
    trackingNumber,
    barcode: trackingNumber,
    qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${trackingNumber}`
  };

  console.log('🎯 Création du colis avec tracking:', trackingNumber);  
  const package = await Package.create(packageData);

  // Créer l'historique de tracking initial
  await TrackingHistory.create({
    package: package._id,
    status: 'created',
    location: package.currentLocation,
    description: 'Colis créé dans le système'
  });

  res.status(201).json({
    success: true,
    message: 'Colis créé avec succès',
    data: package
  });
});

// @desc    Get all packages
// @route   GET /api/packages
// @access  Private
// Dans votre contrôleur packages (backend)
const getPackages = asyncHandler(async (req, res) => {
  console.log('🔍 GET /api/packages called');
  console.log('👤 User:', req.user?.email, 'Role:', req.user?.role);
  console.log('📋 Query params:', req.query);

  const { page = 1, limit = 100, status, search } = req.query; // Augmenter la limite par défaut
  
  let query = {};
  
  // Filtrer par statut
  if (status && status !== 'all') {
    query.status = status;
    console.log('🎯 Status filter:', status);
  }
  
  // Recherche par numéro de suivi ou nom du destinataire
  if (search) {
    query.$or = [
      { trackingNumber: { $regex: search, $options: 'i' } },
      { 'recipient.name': { $regex: search, $options: 'i' } },
      { 'sender.name': { $regex: search, $options: 'i' } }
    ];
    console.log('🔎 Search term:', search);
  }

  // Pour les livreurs, ne montrer que leurs colis assignés
  if (req.user.role === 'courier') {
    query.assignedCourier = req.user._id;
    console.log('🚚 Courier filter applied');
  }

  console.log('📊 Final query:', JSON.stringify(query));

  // Pour l'admin, ne pas paginer par défaut ou utiliser une limite élevée
  const packages = await Package.find(query)
    .populate('assignedCourier', 'firstName lastName email phone')
    .limit(req.user.role === 'admin' ? 1000 : limit * 1) // Limite élevée pour admin
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Package.countDocuments(query);

  console.log('✅ Found packages:', packages.length);
  console.log('📦 First few packages:', packages.slice(0, 3).map(p => ({
    id: p._id,
    tracking: p.trackingNumber,
    recipient: p.recipient.name,
    status: p.status
  })));

  res.json({
    success: true,
    count: packages.length,
    total,
    data: packages
  });
});

// @desc    Get single package
// @route   GET /api/packages/:id
// @access  Private
const getPackage = asyncHandler(async (req, res) => {
  const package = await Package.findById(req.params.id)
    .populate('assignedCourier', 'firstName lastName email');

  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé'
    });
  }

  res.json({
    success: true,
    data: package
  });
});

// @desc    Track package by tracking number
// @route   GET /api/packages/track/:trackingNumber
// @access  Public
const trackPackage = asyncHandler(async (req, res) => {
  const package = await Package.findOne({ 
    trackingNumber: req.params.trackingNumber.toUpperCase() 
  }).populate('assignedCourier', 'firstName lastName');

  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé'
    });
  }

  const history = await TrackingHistory.find({ package: package._id })
    .sort({ timestamp: 1 });

  res.json({
    success: true,
    data: {
      package,
      history
    }
  });
});

// @desc    Update package status
// @route   PUT /api/packages/:id/status
// @access  Private/Admin/Courier
const updatePackageStatus = asyncHandler(async (req, res) => {
  const { status, location, description } = req.body;
  
  const package = await Package.findById(req.params.id);
  
  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé'
    });
  }

  const oldStatus = package.status;

  // Vérifier si le livreur peut modifier seulement ses colis assignés
  if (req.user.role === 'courier' && 
      package.assignedCourier?.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Non autorisé à modifier ce colis'
    });
  }

  // Vérifier si le statut a changé
  if (oldStatus !== status) {
    package.status = status;
    if (location) package.currentLocation = location;
    await package.save();

    // Ajouter à l'historique
    await TrackingHistory.create({
      package: package._id,
      status,
      location: location || package.currentLocation,
      description: description || `Statut mis à jour: ${status}`
    });

    // Envoyer l'email de mise à jour
    try {
      await emailService.sendStatusUpdateEmail(package, oldStatus, status);
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email:', error);
    }
  }

  res.json({
    success: true,
    message: 'Statut du colis mis à jour',
    data: package
  });
});

module.exports = {
  createPackage,
  getPackages,
  getPackage,
  trackPackage,
  updatePackageStatus
};