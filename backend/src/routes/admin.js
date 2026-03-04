// src/routes/admin.js
const express = require('express');
const {
  getUsers,
  updateUserStatus,
  updateUserRole,
  getStatistics,
  getCourierLogs,
  markPackageReceived
} = require('../controllers/adminController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Routes pour la gestion des utilisateurs
router.get('/users', auth, authorize('admin'), getUsers);
router.put('/users/:id/status', auth, authorize('admin'), updateUserStatus);
router.put('/users/:id/role', auth, authorize('admin'), updateUserRole);

// Routes pour les statistiques
router.get('/statistics', auth, authorize('admin'), getStatistics);

// Routes pour les logs des livreurs
router.get('/couriers/:id/logs', auth, authorize('admin'), getCourierLogs);

// Routes pour la réception des colis
router.put('/packages/:id/receive', auth, authorize('admin'), markPackageReceived);

module.exports = router;