const express = require('express');
const supportpartner = require('../controllers/SupportPartnerController');
const JWT = require('../middleware/jwt');
const router = express.Router();

// get

router.get('/fetch/supportpartner', supportpartner.getSupportPartner);

module.exports = router;