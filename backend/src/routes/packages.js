// src/routes/packages.js
const express = require('express');
const {
  createPackage,
  getPackages,
  getPackage,
  trackPackage,
  updatePackageStatus
} = require('../controllers/packageController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Routes publiques
router.get('/track/:trackingNumber', trackPackage);

// Routes protégées
router.get('/', auth, getPackages);
router.get('/:id', auth, getPackage);
router.post('/', auth, authorize('admin'), createPackage);
router.put('/:id/status', auth, authorize('admin', 'courier'), updatePackageStatus);

module.exports = router;