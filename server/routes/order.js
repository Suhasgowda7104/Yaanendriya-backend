const express = require('express');
const OrderController = require('../controllers/OrderController');
const JWT = require('../middleware/jwt');
//const newlyaddedtechnicalresources = require('../controllers/technicalresourcecontroller')
const router = express.Router();

router.get("/list", [JWT.checkJwt], OrderController.getOrders);

router.get("/details", [JWT.checkJwt], OrderController.getOrderDetails);

router.get("/invoice", [JWT.checkJwt], OrderController.getOrderByInvoice);

module.exports = router;