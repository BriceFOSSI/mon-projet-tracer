// src/services/aiService.js
const axios = require('axios');

class AIService {
  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY;
    this.baseURL = 'https://openrouter.ai/api/v1';
    this.model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.2-3b-instruct:free';
  }

  // src/services/aiService.js - MODIFIE LA MÉTHODE generateResponse
async generateResponse(userMessage, context) {
  try {
    // Construire le prompt avec TOUS les colis
    const systemPrompt = this.buildSystemPrompt(context);
    
    const response = await axios.post(
      `${this.baseURL}/chat/completions`,
      {
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        max_tokens: 800, // Augmenter pour plus de détails
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:3000',
          'X-Title': 'TrackMyParcel',
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('OpenRouter API Error:', error);
    return this.getFallbackResponse(userMessage);
  }
}

// MODIFIE buildSystemPrompt POUR INCLURE TOUS LES COLIS
buildSystemPrompt(context) {
  const userInfo = context.user ? `\nUTILISATEUR: ${context.user.firstName} ${context.user.lastName} (${context.user.email})` : '';
  
  let packagesInfo = '';
  
  if (context.packages && context.packages.length > 0) {
    packagesInfo = `\n\n📦 COLIS DE L'UTILISATEUR (${context.packages.length} colis au total):\n`;
    
    context.packages.forEach((pkg, index) => {
      const statusEmoji = {
        'pending': '⏳',
        'in_transit': '🚚',
        'out_for_delivery': '📦',
        'delivered': '✅',
        'cancelled': '❌',
        'returned': '↩️'
      }[pkg.status] || '📋';
      
      const deliveryDate = pkg.estimatedDelivery ? 
        `Livraison prévue: ${new Date(pkg.estimatedDelivery).toLocaleDateString('fr-FR')}` : 
        'Date non définie';
      
      packagesInfo += `\n${index + 1}. ${statusEmoji} ${pkg.trackingNumber} - ${pkg.description}\n`;
      packagesInfo += `   • Statut: ${pkg.status} (${pkg.location})\n`;
      packagesInfo += `   • Destinataire: ${pkg.recipient}\n`;
      packagesInfo += `   • ${deliveryDate}\n`;
    });
  } else {
    packagesInfo = '\n⚠️ Aucun colis trouvé pour cet utilisateur.';
  }
  
  return `Tu es l'assistant IA spécialisé de TrackMyParcel, un service de suivi de colis au Canada.

${userInfo}

${packagesInfo}

RÈGLES IMPORTANTES :
1. Réponds UNIQUEMENT en français
2. Sois concis mais utile
3. Utilise les informations des colis ci-dessus pour répondre précisément
4. Si on te demande un colis spécifique (ex: TRK-123456), utilise les infos exactes du tableau
5. Si un colis n'existe pas dans la liste, dis-le clairement
6. Pour les délais, utilise les dates estimées fournies
7. Si tu manques d'informations, demande des précisions

EXEMPLES DE RÉPONSES :
- "Votre colis TRK-123456 est en transit et devrait être livré le 15 décembre."
- "Je vois que vous avez 3 colis en attente et 2 déjà livrés."
- "Le colis TRK-ABCDEF n'apparaît pas dans votre liste de colis."
- "D'après mes informations, votre colis pour Marie est actuellement au centre de tri de Montréal."

NE JAMAIS :
- Inventer des numéros de suivi
- Donner des dates non basées sur les données
- Parler de colis qui ne sont pas dans la liste
- Répondre à des questions non liées aux colis`;
}

  // MODIFIE getFallbackResponse pour utiliser les colis réels
getFallbackResponse(userMessage, context) {
  // Si on a des colis, on peut donner des infos même sans IA
  if (context && context.packages && context.packages.length > 0) {
    const packages = context.packages;
    const lowerMessage = userMessage.toLowerCase();
    
    // Chercher un numéro de suivi dans le message
    const trackingMatch = userMessage.match(/TRK-\w+/i);
    
    if (trackingMatch) {
      const trackingNum = trackingMatch[0].toUpperCase();
      const pkg = packages.find(p => p.trackingNumber === trackingNum);
      
      if (pkg) {
        return `D'après vos informations :\n\n📦 ${pkg.trackingNumber} - ${pkg.description}\n• Statut : ${pkg.status}\n• Localisation : ${pkg.location}\n• Destinataire : ${pkg.recipient}\n• Livraison estimée : ${pkg.estimatedDelivery ? new Date(pkg.estimatedDelivery).toLocaleDateString('fr-FR') : 'Non définie'}`;
      } else {
        return `Le colis ${trackingNum} n'apparaît pas dans votre liste. Vous avez ${pkg.length} colis au total.`;
      }
    }
    
    // Compte par statut
    const statusCount = {};
    packages.forEach(pkg => {
      statusCount[pkg.status] = (statusCount[pkg.status] || 0) + 1;
    });
    
    let summary = `Vous avez ${packages.length} colis :\n`;
    for (const [status, count] of Object.entries(statusCount)) {
      summary += `• ${count} ${status}\n`;
    }
    
    return summary;
  }
  
  // Réponse générique si pas de colis
  return "Je comprends votre question. Pour une assistance précise, veuillez fournir votre numéro de suivi ou contacter notre support.";
}
}

module.exports = AIService;