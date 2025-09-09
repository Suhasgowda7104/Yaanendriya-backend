const express = require('express');
const router = express.Router();
const SettingsController = require('../controllers/SettingsController');

// Static context endpoints for fetching the content
router.get('/contact-info', SettingsController.getContactInfo); // Fetch phone & email
router.get('/contact-address', SettingsController.getContactAddress); // Fetch company address
router.get('/privacy-policy', SettingsController.getPrivacyPolicy); // Fetch privacy policy
router.get('/returns-exchange', SettingsController.getReturnsExchange); // Fetch returns & exchange policy
router.get('/terms-and-conditions', SettingsController.getTermsAndConditions); // Fetch terms & conditions
router.get('/company-name', SettingsController.getCompanyName); // Fetch company name
router.get('/header-logo', SettingsController.getHeaderLogo); // Fetch header logo
router.get('/footer-logo', SettingsController.getFooterLogo); // Fetch footer logo
router.get('/faqs', SettingsController.getFAQs); // Fetch FAQs

module.exports = router;
