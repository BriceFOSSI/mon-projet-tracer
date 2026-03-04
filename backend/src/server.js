// src/server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// 🔥 CHARGER LES VARIABLES D'ENVIRONNEMENT EN PREMIER 🔥
dotenv.config();

const connectDB = require('./config/database');
const corsOptions = require('./config/cors');
const errorHandler = require('./middleware/errorHandler');
const InitService = require('./services/initService');
const aiRoutes = require('./routes/ai');
const clientRoutes = require('./routes/client'); 

const app = express();

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/packages', require('./routes/packages'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/courier', require('./routes/courier'));
app.use('/api/ai', aiRoutes);
app.use('/api/client', clientRoutes);
// Route de test
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: '🚀 Serveur backend opérationnel!',
    timestamp: new Date().toISOString()
  });
});
app.post('/api/admin/force-reset', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Non autorisé en production'
    });
  }
  
  try {
    await InitService.resetData();
    res.json({
      success: true,
      message: 'Données réinitialisées avec succès'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la réinitialisation'
    });
  }
});
// Route pour réinitialiser les données (optionnel - à protéger en production)
app.post('/api/admin/reset-data', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Non autorisé en production'
    });
  }
  
  await InitService.resetData();
  res.json({
    success: true,
    message: 'Données réinitialisées avec succès'
  });
});

// Middleware de gestion d'erreurs
app.use(errorHandler);

// CORRECTION : Gérer les routes non trouvées avec une approche différente
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} non trouvée`
  });
});

// Connexion DB et initialisation
const startServer = async () => {
  try {
    // Connexion à MongoDB
    await connectDB();
    
    // Initialisation des données par défaut
    await InitService.initializeDefaultData();
    
    // Démarrer le serveur
    const PORT = process.env.PORT || 5000;
    
    app.listen(PORT, () => {
      console.log(`\n✅ Serveur backend démarré sur le port ${PORT}`);
      console.log(`🌐 Environnement: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`👤 Comptes créés:`);
      console.log(`   - Admin: admin@tracking.com / admin123`);
      console.log(`   - Livreur: livreur@tracking.com / livreur123`);
      console.log(`   - Client: client@tracking.com / client123`);
      console.log(`\n🚀 Prêt à recevoir des requêtes!`);
    });
    
  } catch (error) {
    console.error('❌ Erreur au démarrage du serveur:', error);
    process.exit(1);
  }
};

// Démarrer le serveur
startServer();