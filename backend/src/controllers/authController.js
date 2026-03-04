// src/controllers/authController.js
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');
const User = require('../models/User');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role, phone } = req.body;

  // Vérifier si l'utilisateur existe
  const userExists = await User.findOne({ email });
  if (userExists) {
    return res.status(400).json({
      success: false,
      message: 'Un utilisateur avec cet email existe déjà'
    });
  }

  // Hasher le mot de passe avant de créer l'utilisateur
  const hashedPassword = await User.hashPassword(password);

  // Créer l'utilisateur
  const user = await User.create({
    firstName,
    lastName,
    email,
    password: hashedPassword,
    role: role || 'user',
    phone
  });

  const token = generateToken(user._id);
  
  res.status(201).json({
    success: true,
    message: 'Utilisateur créé avec succès',
    token,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      phone: user.phone
    }
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Vérifier l'email et le mot de passe
  const user = await User.findOne({ email });
  
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Email ou mot de passe incorrect'
    });
  }

  // Vérifier le mot de passe
  const isPasswordCorrect = await user.correctPassword(password);
  
  if (!isPasswordCorrect) {
    return res.status(401).json({
      success: false,
      message: 'Email ou mot de passe incorrect'
    });
  }

  if (!user.isActive) {
    return res.status(401).json({
      success: false,
      message: 'Compte désactivé. Contactez l\'administrateur.'
    });
  }

  const token = generateToken(user._id);

  res.json({
    success: true,
    message: 'Connexion réussie',
    token,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      phone: user.phone
    }
  });
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

module.exports = {
  register,
  login,
  getMe
};