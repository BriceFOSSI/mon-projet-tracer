// src/controllers/clientController.js
const asyncHandler = require('../utils/asyncHandler');
const Package = require('../models/Package');

// @desc    Get packages for the logged-in client
// @route   GET /api/client/packages
// @access  Private/Client
const getClientPackages = asyncHandler(async (req, res) => {
  console.log(`🔍 GET /api/client/packages - Client: ${req.user.email}`);
  
  const { status, search } = req.query;
  let query = { 'sender.email': req.user.email }; // Filtrer par email du client
  
  // Filtrer par statut
  if (status && status !== 'all') {
    query.status = status;
    console.log(`🎯 Status filter: ${status}`);
  }
  
  // Recherche
  if (search) {
    query.$or = [
      { trackingNumber: { $regex: search, $options: 'i' } },
      { 'recipient.name': { $regex: search, $options: 'i' } }
    ];
    console.log(`🔎 Search term: ${search}`);
  }
  
  const packages = await Package.find(query)
    .populate('assignedCourier', 'firstName lastName email phone')
    .sort({ createdAt: -1 });
  
  console.log(`✅ Found ${packages.length} packages for ${req.user.email}`);
  
  res.json({
    success: true,
    count: packages.length,
    data: packages
  });
});

// @desc    Track a specific package (client access)
// @route   GET /api/client/packages/:trackingNumber/track
// @access  Private/Client
const trackClientPackage = asyncHandler(async (req, res) => {
  const { trackingNumber } = req.params;
  
  console.log(`🔍 Tracking package ${trackingNumber} for client ${req.user.email}`);
  
  const package = await Package.findOne({
    trackingNumber: trackingNumber.toUpperCase(),
    'sender.email': req.user.email // Vérifier que le client en est l'expéditeur
  }).populate('assignedCourier', 'firstName lastName');
  
  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé ou non autorisé'
    });
  }
  
  res.json({
    success: true,
    data: package
  });
});

// @desc    Get client delivery history
// @route   GET /api/client/deliveries/history
// @access  Private/Client
const getClientDeliveryHistory = asyncHandler(async (req, res) => {
  const packages = await Package.find({
    'sender.email': req.user.email,
    status: 'delivered'
  }).sort({ actualDelivery: -1 });
  
  res.json({
    success: true,
    count: packages.length,
    data: packages
  });
});

module.exports = {
  getClientPackages,
  trackClientPackage,
  getClientDeliveryHistory
};