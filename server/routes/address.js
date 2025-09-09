const express = require('express');
const router = express.Router();
const AddressController = require('../controllers/AddressController');
const JWT = require('../middleware/jwt');

// Address routes
router.post('/create', [JWT.checkJwt], AddressController.createAddress);  // Create a new address
router.get('/all', JWT.checkJwt, AddressController.getAllAddresses); // Get all addresses
router.get('/default', JWT.checkJwt, AddressController.getDefaultAddress); // Get default address - MOVED BEFORE /:id
router.get('/:id', JWT.checkJwt, AddressController.getAddressById); // Get address by ID
router.put('/:id', JWT.checkJwt, AddressController.updateAddress); // Update address
router.delete('/:id', JWT.checkJwt, AddressController.deleteAddress); // Delete address

// Default address management
router.put('/:id/set-default', JWT.checkJwt, AddressController.setDefaultAddress);

module.exports = router;