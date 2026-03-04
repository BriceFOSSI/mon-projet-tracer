// src/data/defaultData.js
const { faker } = require('@faker-js/faker');

// Villes et provinces canadiennes
const canadianCities = [
  { city: 'Toronto', province: 'ON', postalCode: 'M5V' },
  { city: 'Vancouver', province: 'BC', postalCode: 'V6B' },
  { city: 'Montréal', province: 'QC', postalCode: 'H3A' },
  { city: 'Calgary', province: 'AB', postalCode: 'T2P' },
  { city: 'Ottawa', province: 'ON', postalCode: 'K1P' },
  { city: 'Edmonton', province: 'AB', postalCode: 'T5J' },
  { city: 'Winnipeg', province: 'MB', postalCode: 'R3C' },
  { city: 'Quebec City', province: 'QC', postalCode: 'G1R' },
  { city: 'Hamilton', province: 'ON', postalCode: 'L8P' },
  { city: 'Halifax', province: 'NS', postalCode: 'B3J' }
];

// Entreprises canadiennes
const canadianCompanies = [
  'Amazon Canada', 'Best Buy Canada', 'Canadian Tire', 'Walmart Canada',
  'Indigo Books', 'Sport Chek', 'Home Depot Canada', 'Lululemon',
  'Sephora Canada', 'Apple Canada', 'Dell Canada', 'Staples Canada',
  'Costco Canada', 'IKEA Canada', 'The Bay', 'Roots Canada'
];

// Descriptions de colis
const packageDescriptions = [
  'Livre et matériel éducatif',
  'Vêtements et accessoires de mode',
  'Électronique et accessoires',
  'Produits de beauté et cosmétiques',
  'Articles de sport et équipement',
  'Meubles et décoration maison',
  'Jouets et jeux pour enfants',
  'Produits alimentaires et épicerie',
  'Matériel informatique',
  'Articles de jardinage',
  'Équipement de cuisine',
  'Produits pour animaux',
  'Instruments de musique',
  'Fournitures de bureau',
  'Équipement de camping',
  'Produits de santé'
];

// ========== GÉNÉRATION DES UTILISATEURS ==========
const generateUsers = () => {
  const users = [
    // Admin
    {
      firstName: 'Admin',
      lastName: 'System',
      email: 'admin@tracking.com',
      password: 'admin123',
      role: 'admin',
      phone: '+1 (416) 555-0100',
      isActive: true,
      address: '123 Admin Street, Toronto, ON M5V 1A1'
    },
    // Livreurs
    {
      firstName: 'Pierre',
      lastName: 'Mauray',
      email: 'pierre@tracking.com',
      password: 'livreur123',
      role: 'courier',
      phone: '+1 (514) 555-0101',
      isActive: true,
      address: '456 Rue Saint-Denis, Montréal, QC H3A 2B2'
    },
    {
      firstName: 'David',
      lastName: 'Roy',
      email: 'david@tracking.com',
      password: 'livreur123',
      role: 'courier',
      phone: '+1 (403) 555-0103',
      isActive: true,
      address: '789 Stephen Avenue, Calgary, AB T2P 3C3'
    },
    // CLIENT PRINCIPAL - Sophie (plein d'activités)
    {
      firstName: 'Marie',
      lastName: 'Gagnon',
      email: 'sophie@tracking.com',
      password: 'client123',
      role: 'client',
      phone: '+1 (604) 555-0102',
      isActive: true,
      address: '1010 Granville Street, Vancouver, BC V6B 4D4'
    },
    // Client 2 - Jean (quelques colis)
    {
      firstName: 'Jean',
      lastName: 'Tremblay',
      email: 'jean@tracking.com',
      password: 'client123',
      role: 'client',
      phone: '+1 (418) 555-0104',
      isActive: true,
      address: '222 Grande Allée, Quebec City, QC G1R 5E5'
    },
    // Client 3 - Sarah (quelques colis)
    {
      firstName: 'Sarah',
      lastName: 'Martin',
      email: 'sarah@tracking.com',
      password: 'client123',
      role: 'client',
      phone: '+1 (613) 555-0105',
      isActive: true,
      address: '333 Bank Street, Ottawa, ON K1P 6F6'
    }
  ];

  // Générer 5 clients supplémentaires avec peu d'activités
  for (let i = 0; i < 5; i++) {
    const city = canadianCities[Math.floor(Math.random() * canadianCities.length)];
    users.push({
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      email: faker.internet.email().toLowerCase(),
      password: 'client123',
      role: 'client',
      phone: `+1 (${faker.string.numeric(3)}) ${faker.string.numeric(3)}-${faker.string.numeric(4)}`,
      isActive: true,
      address: generateCanadianAddress(city)
    });
  }

  return users;
};

// Générer adresse
const generateCanadianAddress = (cityInfo) => {
  const streets = [
    'Rue Sainte-Catherine', 'Yonge Street', 'Robson Street', 'Rue Saint-Denis',
    'Stephen Avenue', 'Bank Street', 'Portage Avenue', 'Grande Allée',
    'Main Street', 'Barrington Street', 'Rue Sherbrooke', 'Bloor Street',
    'Granville Street', 'Rue Saint-Laurent', 'Jasper Avenue', 'Rue Peel'
  ];

  return `${faker.number.int({ min: 100, max: 9999 })} ${streets[Math.floor(Math.random() * streets.length)]}, ${cityInfo.city}, ${cityInfo.province} ${cityInfo.postalCode} ${faker.string.numeric(1)}${faker.string.alpha(1)}${faker.string.numeric(1)}`;
};

// ========== GÉNÉRATION DES COLIS ==========
const generatePackages = (users) => {
  const packages = [];
  
  // Trouver les utilisateurs spécifiques
  const sophie = users.find(u => u.email === 'sophie@tracking.com'); // Client principal
  const jean = users.find(u => u.email === 'jean@tracking.com');
  const sarah = users.find(u => u.email === 'sarah@tracking.com');
  const pierre = users.find(u => u.email === 'pierre@tracking.com'); // Livreur
  const david = users.find(u => u.email === 'david@tracking.com'); // Livreur
  
  const couriers = [pierre, david];
  const allClients = users.filter(u => u.role === 'client');
  
  // ========== COLIS POUR SOPHIE (20 colis - beaucoup d'activité) ==========
  console.log(`📦 Création de 20 colis pour ${sophie.firstName} ${sophie.lastName} (${sophie.email})`);
  
  for (let i = 1; i <= 20; i++) {
    const status = getSophiePackageStatus(i); // Statuts variés
    const city = canadianCities[Math.floor(Math.random() * canadianCities.length)];
    
    const packageData = createPackageData({
      client: sophie,
      packageNumber: i,
      totalPackages: 20,
      status,
      couriers,
      city
    });
    
    packages.push(packageData);
  }
  
  // ========== COLIS POUR JEAN (8 colis) ==========
  console.log(`📦 Création de 8 colis pour ${jean.firstName} ${jean.lastName}`);
  
  for (let i = 1; i <= 8; i++) {
    const status = getJeanPackageStatus(i);
    const city = canadianCities[Math.floor(Math.random() * canadianCities.length)];
    
    const packageData = createPackageData({
      client: jean,
      packageNumber: i,
      totalPackages: 8,
      status,
      couriers,
      city
    });
    
    packages.push(packageData);
  }
  
  // ========== COLIS POUR SARAH (6 colis) ==========
  console.log(`📦 Création de 6 colis pour ${sarah.firstName} ${sarah.lastName}`);
  
  for (let i = 1; i <= 6; i++) {
    const status = getSarahPackageStatus(i);
    const city = canadianCities[Math.floor(Math.random() * canadianCities.length)];
    
    const packageData = createPackageData({
      client: sarah,
      packageNumber: i,
      totalPackages: 6,
      status,
      couriers,
      city
    });
    
    packages.push(packageData);
  }
  
  // ========== COLIS POUR AUTRES CLIENTS (1-2 colis chacun) ==========
  const otherClients = allClients.filter(c => 
    ![sophie.email, jean.email, sarah.email].includes(c.email)
  );
  
  otherClients.forEach(client => {
    const numPackages = Math.floor(Math.random() * 2) + 1;
    console.log(`📦 Création de ${numPackages} colis pour ${client.firstName} ${client.lastName}`);
    
    for (let i = 1; i <= numPackages; i++) {
      const status = Math.random() > 0.7 ? 'delivered' : 'pending';
      const city = canadianCities[Math.floor(Math.random() * canadianCities.length)];
      
      const packageData = createPackageData({
        client,
        packageNumber: i,
        totalPackages: numPackages,
        status,
        couriers,
        city
      });
      
      packages.push(packageData);
    }
  });
  
  console.log(`✅ Total des colis créés: ${packages.length}`);
  return packages;
};

// ========== FONCTIONS HELPER ==========

// Déterminer le statut des colis de Sophie (variés et intéressants)
function getSophiePackageStatus(index) {
  const statuses = [
    'pending', 'in_transit', 'out_for_delivery', 'delivered', 'delivered',
    'in_transit', 'pending', 'out_for_delivery', 'delivered', 'in_transit',
    'delivered', 'pending', 'out_for_delivery', 'in_transit', 'delivered',
    'delivered', 'in_transit', 'pending', 'out_for_delivery', 'delivered'
  ];
  return statuses[index - 1] || 'pending';
}

// Statuts pour Jean
function getJeanPackageStatus(index) {
  const statuses = ['delivered', 'in_transit', 'pending', 'delivered', 'out_for_delivery', 'delivered', 'pending', 'delivered'];
  return statuses[index - 1] || 'pending';
}

// Statuts pour Sarah
function getSarahPackageStatus(index) {
  const statuses = ['delivered', 'pending', 'in_transit', 'delivered', 'out_for_delivery', 'delivered'];
  return statuses[index - 1] || 'pending';
}

// Créer les données d'un colis
function createPackageData({ client, packageNumber, totalPackages, status, couriers, city }) {
  const recipientCity = canadianCities[Math.floor(Math.random() * canadianCities.length)];
  const company = canadianCompanies[Math.floor(Math.random() * canadianCompanies.length)];
  const description = packageDescriptions[Math.floor(Math.random() * packageDescriptions.length)];
  
  // Dates réalistes basées sur le statut
  const createdDate = faker.date.recent({ days: 30 });
  let estimatedDelivery, actualDelivery, currentLocation, assignedCourier;
  
  switch (status) {
    case 'delivered':
      estimatedDelivery = faker.date.recent({ days: 5 });
      actualDelivery = new Date(estimatedDelivery.getTime() + faker.number.int({ min: 1, max: 4 }) * 60 * 60 * 1000);
      currentLocation = `Livré - ${recipientCity.city}`;
      assignedCourier = couriers[Math.floor(Math.random() * couriers.length)]._id;
      break;
    case 'out_for_delivery':
      estimatedDelivery = faker.date.soon({ days: 1 });
      currentLocation = `En livraison - ${recipientCity.city}`;
      assignedCourier = couriers[Math.floor(Math.random() * couriers.length)]._id;
      break;
    case 'in_transit':
      estimatedDelivery = faker.date.soon({ days: 3 });
      currentLocation = `Centre de tri ${city.city}`;
      break;
    default: // pending
      estimatedDelivery = faker.date.soon({ days: 7 });
      currentLocation = 'Entrepôt principal';
  }
  
  const weight = faker.number.float({ min: 0.5, max: 20, fractionDigits: 1 });
  const value = faker.number.float({ min: 20, max: 1000, fractionDigits: 2 });
  const basePrice = calculateBasePrice(weight, value);
  const insuranceFee = value > 500 ? faker.number.float({ min: 5, max: 15, fractionDigits: 2 }) : 0;
  const specialHandlingFee = Math.random() > 0.7 ? faker.number.float({ min: 3, max: 10, fractionDigits: 2 }) : 0;
  const totalPrice = basePrice + insuranceFee + specialHandlingFee;
  
  const recipientName = `${faker.person.firstName()} ${faker.person.lastName()}`;
  
  const packageData = {
    // EXPÉDITEUR = LE CLIENT (son email)
    sender: {
      name: `${client.firstName} ${client.lastName}`,
      address: client.address,
      phone: client.phone,
      email: client.email  // CRITIQUE : C'est l'email du client
    },
    
    // DESTINATAIRE
    recipient: {
      name: recipientName,
      address: generateCanadianAddress(recipientCity),
      phone: `+1 (${faker.string.numeric(3)}) ${faker.string.numeric(3)}-${faker.string.numeric(4)}`,
      email: faker.internet.email().toLowerCase()
    },
    
    // DÉTAILS
    details: {
      weight: weight,
      dimensions: {
        length: faker.number.int({ min: 15, max: 80 }),
        width: faker.number.int({ min: 10, max: 50 }),
        height: faker.number.int({ min: 5, max: 30 })
      },
      description: `${description} - ${company}`,
      value: value,
      precautions: {
        fragile: Math.random() > 0.7,
        temperatureSensitive: Math.random() > 0.9,
        signatureRequired: Math.random() > 0.6,
        insurance: value > 300
      }
    },
    
    // PRIX
    pricing: {
      basePrice: basePrice,
      insuranceFee: insuranceFee,
      specialHandlingFee: specialHandlingFee,
      totalPrice: totalPrice
    },
    
    // LIVRAISON
    status: status,
    currentLocation: currentLocation,
    estimatedDelivery: estimatedDelivery,
    assignedCourier: assignedCourier,
    
    // NOTES SPÉCIALES POUR CERTAINS COLIS
    notes: packageNumber === 1 ? `Commande #${Math.floor(Math.random() * 10000)} - Client fidèle` : 
           packageNumber === totalPackages ? 'Dernière commande du mois' : undefined,
    
    // TIMESTAMPS
    createdAt: createdDate,
    updatedAt: status === 'delivered' ? actualDelivery : new Date()
  };
  
  if (status === 'delivered') {
    packageData.actualDelivery = actualDelivery;
    packageData.receivedBy = recipientName;
    packageData.receivedAt = actualDelivery;
    packageData.isEditable = false;
  }
  
  return packageData;
}

// Calculer le prix de base
function calculateBasePrice(weight, value) {
  let base = weight * 2.5; // 2.5$/kg
  if (value > 500) base += 10;
  if (value > 1000) base += 15;
  return parseFloat(base.toFixed(2));
}

// ========== EXPORT ==========
const defaultUsers = generateUsers();
const defaultPackages = generatePackages(defaultUsers);

module.exports = {
  defaultUsers,
  defaultPackages
};