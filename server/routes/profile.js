const express = require('express');
const router = express.Router();
const ProfileController = require('../controllers/ProfileController');
const JWT = require('../middleware/jwt');

// Profile routes
router.get('/me', [JWT.checkJwt], ProfileController.getUserProfile);
router.get('/user/:userId', JWT.checkJwt, ProfileController.getUserProfileById);
router.put('/update', JWT.checkJwt, ProfileController.updateProfile);
router.put('/user/:userId/update', JWT.checkJwt, ProfileController.updateProfile);
router.put('/change-password', JWT.checkJwt, ProfileController.changePassword);

module.exports = router; 