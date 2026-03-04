// mongo-init.js
db = db.getSiblingDB('tracking_system');

// Créer un utilisateur admin pour l'application
db.createUser({
  user: 'tracking_user',
  pwd: 'tracking_password',
  roles: [
    {
      role: 'readWrite',
      db: 'tracking_system'
    }
  ]
});

// Créer des collections initiales
db.createCollection('users');
db.createCollection('packages');
db.createCollection('trackinghistories');

print('✅ Base de données tracking_system initialisée');