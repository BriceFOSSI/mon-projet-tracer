// src/controllers/adminController.js

const EmailService = require('../utils/emailService');

const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const Package = require('../models/Package');
const TrackingHistory = require('../models/TrackingHistory');

// @desc    Get all users with filters
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 100, role, search, isActive } = req.query;
  
  let query = {};
  
  if (role) query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';
  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }

  const users = await User.find(query)
    .select('-password')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    count: users.length,
    total,
    data: users
  });
});

// @desc    Update user status
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Utilisateur non trouvé'
    });
  }

  res.json({
    success: true,
    message: `Utilisateur ${isActive ? 'activé' : 'désactivé'} avec succès`,
    data: user
  });
});

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Utilisateur non trouvé'
    });
  }

  res.json({
    success: true,
    message: 'Rôle utilisateur mis à jour',
    data: user
  });
});

// @desc    Get package statistics
// @route   GET /api/admin/statistics
// @access  Private/Admin
const getStatistics = asyncHandler(async (req, res) => {
  const totalPackages = await Package.countDocuments();
  const deliveredPackages = await Package.countDocuments({ status: 'delivered' });
  const inTransitPackages = await Package.countDocuments({ status: 'in_transit' });
  const pendingPackages = await Package.countDocuments({ status: 'pending' });
  
  const totalUsers = await User.countDocuments();
  const totalCouriers = await User.countDocuments({ role: 'courier' });
  const activeUsers = await User.countDocuments({ isActive: true });

  // Revenus des 30 derniers jours
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const revenueData = await Package.aggregate([
    {
      $match: {
        createdAt: { $gte: thirtyDaysAgo },
        status: 'delivered'
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        revenue: { $sum: "$pricing.totalPrice" },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  res.json({
    success: true,
    data: {
      packages: {
        total: totalPackages,
        delivered: deliveredPackages,
        inTransit: inTransitPackages,
        pending: pendingPackages
      },
      users: {
        total: totalUsers,
        couriers: totalCouriers,
        active: activeUsers
      },
      revenue: {
        total: revenueData.reduce((sum, day) => sum + day.revenue, 0),
        daily: revenueData
      }
    }
  });
});

// @desc    Get courier logs
// @route   GET /api/admin/couriers/:id/logs
// @access  Private/Admin
const getCourierLogs = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  let dateFilter = {};
  if (startDate && endDate) {
    dateFilter.timestamp = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  const logs = await TrackingHistory.find({
    ...dateFilter,
    package: { $in: await Package.find({ assignedCourier: req.params.id }).distinct('_id') }
  })
    .populate('package', 'trackingNumber recipient.name')
    .sort({ timestamp: -1 });

  res.json({
    success: true,
    count: logs.length,
    data: logs
  });
});

// @desc    Mark package as received
// @route   PUT /api/admin/packages/:id/receive
// @access  Private/Admin
const markPackageReceived = asyncHandler(async (req, res) => {
  const { receivedBy } = req.body;
  
  const package = await Package.findById(req.params.id);
  
  if (!package) {
    return res.status(404).json({
      success: false,
      message: 'Colis non trouvé'
    });
  }

  const oldStatus = package.status;

  // Mettre à jour le colis
  package.receivedBy = receivedBy;
  package.receivedAt = new Date();
  package.status = 'delivered';
  package.actualDelivery = new Date();
  await package.save();

  // Ajouter à l'historique
  await TrackingHistory.create({
    package: package._id,
    status: 'delivered',
    location: package.currentLocation,
    description: `Colis réceptionné par ${receivedBy}`
  });

  // Envoyer l'email de mise à jour
  try {
    await emailService.sendStatusUpdateEmail(package, oldStatus, 'delivered');
  } catch (error) {
    console.error('Erreur lors de l\'envoi de l\'email:', error);
  }

  res.json({
    success: true,
    message: 'Colis marqué comme réceptionné',
    data: package
  });
});

module.exports = {
  getUsers,
  updateUserStatus,
  updateUserRole,
  getStatistics,
  getCourierLogs,
  markPackageReceived
};