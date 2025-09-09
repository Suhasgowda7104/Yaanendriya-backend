const express = require('express');
const CheckoutController = require('../controllers/CheckoutController');
const JWT = require('../middleware/jwt');
//const newlyaddedtechnicalresources = require('../controllers/technicalresourcecontroller')
const router = express.Router();

router.post("/update", [JWT.checkJwt], CheckoutController.submitCheckout);
router.post("/order", [JWT.checkJwt], CheckoutController.createOrder);


module.exports = router;