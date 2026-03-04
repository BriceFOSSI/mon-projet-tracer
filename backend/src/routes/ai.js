// src/routes/ai.js
const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth'); // Change "protect" en "auth"
const {
  getChatHistory,
  sendMessage,
  resetSession
} = require('../controllers/aiController');

// Appliquer l'authentification à toutes les routes
router.use(auth); // Utilise "auth" au lieu de "protect"

// Routes
router.get('/history/:sessionId', getChatHistory);
router.post('/message', sendMessage);
router.delete('/session/:sessionId', resetSession);

module.exports = router;