const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    // Vérifier si les variables d'environnement sont définies
    if (!process.env.GMAIL_USER || !process.env.GMAIL_PASSWORD) {
      console.warn('⚠️  Variables d\'environnement GMAIL non configurées. Les emails seront loggés dans la console.');
    }
    
    this.transporter = process.env.GMAIL_USER && process.env.GMAIL_PASSWORD ? 
      nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_PASSWORD
        }
      }) : null;
    
    this.emailEnabled = !!this.transporter;
  }

  async sendPackageStatusUpdate(pkg, oldStatus, newStatus) {
    try {
      // Vérifier s'il y a des destinataires
      const recipients = [];
      
      if (pkg.sender?.email) {
        recipients.push(pkg.sender.email);
      }
      
      if (pkg.recipient?.email && pkg.recipient.email !== pkg.sender?.email) {
        recipients.push(pkg.recipient.email);
      }

      if (recipients.length === 0) {
        console.log(`📨 [Email Simulé] Pas de destinataires pour le colis ${pkg.trackingNumber}`);
        return;
      }

      const statusTexts = {
        pending: '⏳ En attente',
        in_transit: '🚚 En transit',
        out_for_delivery: '📦 En cours de livraison',
        delivered: '✅ Livré',
        cancelled: '❌ Annulé',
        returned: '↩️ Retourné'
      };

      const subject = `📦 Mise à jour de votre colis ${pkg.trackingNumber}`;
      
      const html = this.generateStatusUpdateHTML(pkg, oldStatus, newStatus, statusTexts);

      // Si l'email est désactivé, log dans la console
      if (!this.emailEnabled) {
        console.log('📨 [Email Simulé]');
        console.log('   À:', recipients.join(', '));
        console.log('   Sujet:', subject);
        console.log('   Statut:', `${statusTexts[oldStatus] || oldStatus} → ${statusTexts[newStatus] || newStatus}`);
        console.log('   Colis:', pkg.trackingNumber);
        console.log('   Destinataire:', pkg.recipient?.name);
        return;
      }

      // Envoyer l'email
      const mailOptions = {
        from: `"Service de Livraison" <${process.env.GMAIL_USER}>`,
        to: recipients.join(', '),
        subject,
        html
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log(`📧 Email envoyé à ${recipients.length} destinataire(s) pour le colis ${pkg.trackingNumber}`);
      console.log('   Message ID:', info.messageId);

    } catch (error) {
      console.error('❌ Erreur lors de l\'envoi de l\'email:', error.message);
      
      // Log détaillé pour debug
      console.log('🔍 Debug Info:');
      console.log('   GMAIL_USER:', process.env.GMAIL_USER ? 'Défini' : 'Non défini');
      console.log('   GMAIL_PASSWORD:', process.env.GMAIL_PASSWORD ? 'Défini' : 'Non défini');
      console.log('   Package:', pkg.trackingNumber);
      
      // Simuler l'email en cas d'erreur
      console.log('📨 [Email Simulé suite à erreur]');
      const recipients = [];
      if (pkg.sender?.email) recipients.push(pkg.sender.email);
      if (pkg.recipient?.email) recipients.push(pkg.recipient.email);
      console.log('   Destinataires:', recipients.join(', '));
    }
  }

  generateStatusUpdateHTML(pkg, oldStatus, newStatus, statusTexts) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .status-change { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
          .package-info { background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          .status-icon { font-size: 24px; margin-right: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📦 Suivi de Colis</h1>
          <p>Votre colis a été mis à jour</p>
        </div>
        
        <div class="content">
          <h2>Bonjour ${pkg.recipient?.name || 'Client'},</h2>
          <p>Le statut de votre colis a été modifié :</p>
          
          <div class="status-change">
            <h3>📋 Changement de statut</h3>
            <p><strong>Numéro de suivi :</strong> ${pkg.trackingNumber}</p>
            <p><strong>De :</strong> ${statusTexts[oldStatus] || oldStatus}</p>
            <p><strong>À :</strong> ${statusTexts[newStatus] || newStatus}</p>
            <p><strong>Date :</strong> ${new Date().toLocaleString('fr-FR')}</p>
          </div>
          
          <div class="package-info">
            <h3>📦 Informations du colis</h3>
            <p><strong>Destinataire :</strong> ${pkg.recipient?.name || 'Non spécifié'}</p>
            <p><strong>Adresse :</strong> ${pkg.recipient?.address || 'Non spécifiée'}</p>
            <p><strong>Description :</strong> ${pkg.details?.description || 'Non spécifiée'}</p>
            ${pkg.assignedCourier?.firstName ? `<p><strong>Livreur :</strong> ${pkg.assignedCourier.firstName} ${pkg.assignedCourier.lastName}</p>` : ''}
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="http://localhost:3000/track/${pkg.trackingNumber}" class="button">
              🔍 Suivre mon colis
            </a>
          </div>
          
          <p>Vous pouvez suivre votre colis en temps réel sur notre plateforme en cliquant sur le bouton ci-dessus.</p>
          
          <div class="footer">
            <p>Cet email a été envoyé automatiquement par le système de suivi de colis.</p>
            <p>© ${new Date().getFullYear()} Delivery Tracking System. Tous droits réservés.</p>
            <p style="font-size: 10px; color: #999;">ID: ${pkg._id}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Méthode pour envoyer un email de bienvenue
  async sendWelcomeEmail(user) {
    if (!this.emailEnabled) {
      console.log(`📨 [Email Simulé] Email de bienvenue à ${user.email}`);
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Bienvenue sur Delivery Tracking System</h1>
          </div>
          <p>Bonjour ${user.firstName},</p>
          <p>Votre compte a été créé avec succès.</p>
          <p>Vous pouvez maintenant suivre vos colis en temps réel.</p>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: user.email,
      subject: '👋 Bienvenue sur Delivery Tracking System',
      html
    });
  }
}

module.exports = new EmailService();