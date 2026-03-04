// src/routes/courier.js
const express = require('express');
const {
  getTodayStats,
  getCurrentDeliveries,
  getDeliveryHistory,
  startDelivery,
  completeDelivery,
  updateLocation,
  scanPackage,
  assignPackage,
  getAvailablePackages,
} = require('../controllers/courierController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Toutes les routes nécessitent l'authentification et le rôle livreur
router.use(auth);
router.use(authorize('courier'));

// Stats et livraisons
router.get('/stats/today', getTodayStats);
router.get('/deliveries/current', getCurrentDeliveries);
router.get('/deliveries/history', getDeliveryHistory);


// Actions sur les colis
router.post('/packages/:id/start', startDelivery);
router.post('/packages/:id/complete', completeDelivery);

// Tracking
router.post('/location', updateLocation);
router.post('/packages/scan', scanPackage);
router.post('/packages/:id/assign', assignPackage);
router.get('/packages/available', getAvailablePackages);

module.exports = router;