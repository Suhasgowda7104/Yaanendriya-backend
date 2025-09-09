const express = require('express');
const TechnicalResource = require('../controllers/TechnicalResourceController');
const JWT = require('../middleware/jwt');
//const newlyaddedtechnicalresources = require('../controllers/technicalresourcecontroller')
const router = express.Router();

//get
router.get('/fetch/technicalresource', TechnicalResource.getNewlyAddedTechnicalResources);

router.get('/fetch/alltechnicalresource', TechnicalResource.getAllTechnicalResources);
router.get('/fetch/technicalresource/:id', TechnicalResource.getTechnicalResourceById);
router.get('/resourcecategories', TechnicalResource.getAllCategories );
router.get('/fetch/resourcesbycategory/:categoryId', TechnicalResource.getResourcesByCategory);
router.get('/readmore/:id', TechnicalResource.getTechnicalResourceForReadMore);
//post


module.exports = router;