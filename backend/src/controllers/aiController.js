// src/controllers/aiController.js
const asyncHandler = require('../utils/asyncHandler');
const AIService = require('../services/aiService');
const Package = require('../models/Package');

// Service IA
const aiService = new AIService();

// Obtenir l'historique de chat
const getChatHistory = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  
  // Pour l'instant, retourner un tableau vide
  // Tu pourras lier à MongoDB plus tard
  res.json({ 
    success: true,
    messages: [],
    sessionId 
  });
});

// Envoyer un message à l'IA


// Réinitialiser la session
const resetSession = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  
  // Logique de réinitialisation
  res.json({ 
    success: true,
    message: 'Session réinitialisée',
    sessionId 
  });
});

// src/controllers/aiController.js - MODIFIE sendMessage
const sendMessage = asyncHandler(async (req, res) => {
  const { message, sessionId } = req.body;
  
  if (!message || !message.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Le message est requis'
    });
  }

  try {
    // RÉCUPÉRER TOUS LES COLIS DE L'UTILISATEUR
    const userPackages = await Package.find({
      'sender.email': req.user.email
    }).select('trackingNumber status currentLocation estimatedDelivery recipient.name details.description createdAt')
      .sort({ createdAt: -1 })
      .limit(20); // Limiter à 20 colis max pour éviter un prompt trop long
    
    console.log(`📦 Envoyant ${userPackages.length} colis à l'IA pour ${req.user.email}`);
    
    // Préparer le contexte avec TOUS les colis
    const context = {
      user: req.user,
      packages: userPackages.map(pkg => ({
        trackingNumber: pkg.trackingNumber,
        status: pkg.status,
        location: pkg.currentLocation,
        estimatedDelivery: pkg.estimatedDelivery,
        recipient: pkg.recipient.name,
        description: pkg.details?.description || 'Non spécifié',
        createdAt: pkg.createdAt
      }))
    };
    
    // Utiliser le service IA avec le contexte complet
    const aiResponse = await aiService.generateResponse(message, context);
    
    res.json({
      success: true,
      reply: aiResponse,
      sessionId: sessionId || `session_${Date.now()}`,
      timestamp: new Date().toISOString(),
      packagesCount: userPackages.length
    });
  } catch (error) {
    console.error('AI Controller Error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération de la réponse IA'
    });
  }
});

module.exports = {
  getChatHistory,
  sendMessage,
  resetSession
};