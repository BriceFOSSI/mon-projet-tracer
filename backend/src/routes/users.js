// src/routes/users.js
const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
router.get('/', auth, authorize('admin'), asyncHandler(async (req, res) => {
  const users = await User.find().select('-password');
  
  res.json({
    success: true,
    count: users.length,
    data: users
  });
}));

// @desc    Update user role
// @route   PUT /api/users/:id/role
// @access  Private/Admin
router.put('/:id/role', auth, authorize('admin'), asyncHandler(async (req, res) => {
  const { role } = req.body;
  
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Utilisateur non trouvé'
    });
  }

  res.json({
    success: true,
    message: 'Rôle utilisateur mis à jour',
    data: user
  });
}));

module.exports = router;