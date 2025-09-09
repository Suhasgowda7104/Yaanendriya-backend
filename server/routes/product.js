const express = require('express');
const ProductControllers = require('../controllers/productcontroller');
const AdminProductController = require('../controllers/AdminProductController');
const JWT = require('../middleware/jwt');
//const newlyaddedtechnicalresources = require('../controllers/technicalresourcecontroller')
const router = express.Router();

router.get('/list/categories', ProductControllers.getAllCategories);
router.get('/popular/products', ProductControllers.getPopularProducts);

router.get('/toprated/products', ProductControllers.getTopRatedProducts);
router.get('/newlyadded/products', ProductControllers.getNewlyAddedProducts);
//router.get('/technicalresources', newlyaddedtechnicalresources.getNewlyAddedTechnicalResources);
router.get('/fetch/banners', ProductControllers.getAllBanners);
//router.get("/fetch/products", ProductControllers.getProducts);
router.get("/fetch/products", ProductControllers.getProductsWithFilter);
router.get("/fetch/categories", ProductControllers.getCategoriesWithProductCount);
router.get("/details", ProductControllers.getProductDetails);
router.get("/discount", ProductControllers.getProductDiscounts);
router.get("/specification/filter", ProductControllers.getProductSpecificationFilter);
router.get('/featured/products', ProductControllers.getFeaturedProducts);


router.post("/fetch/subcategories", ProductControllers.getSubcategoriesForCategories);
router.post("/add/review", [JWT.checkJwt], ProductControllers.addReview);
//router.get("/fetch/products/category/:productName", ProductControllers.getProducts);


//Admin API's
router.get('/categoryDropdown', AdminProductController.categoryDropdown);
router.get('/subCategoryDropdown/:categoryId',AdminProductController.subCategoryDropdown);
router.get('/sellerDropdown/:event', AdminProductController.sellerSearch);
router.get('/manufaturerDropdown/:event', AdminProductController.manufacturerSearch);

router.post('/saveProduct',[JWT.checkJwt], AdminProductController.saveProduct);
router.get('/productsList',[JWT.checkJwt], AdminProductController.getProductList);
router.put('/deleteProduct',[JWT.checkJwt], AdminProductController.deleteProduct);

router.get('/sellerDropdownById/:id', AdminProductController.sellerDropdownById);
router.get('/manufacturerDropdownById/:id', AdminProductController.manufacturerDropdownById);


router.post('/addDiscount', AdminProductController.addDiscountToProduct);
router.get('/getDiscountList', AdminProductController.getDiscountList);
router.put('/updateStatus', AdminProductController.updateStatus);
router.put('/deleteDisount', AdminProductController.deleteDisount);
router.post('/updateProduct/:id', AdminProductController.updateProduct);
router.get('/getInvoiceNumber',[JWT.checkJwt],AdminProductController.getInvoiceNumber);


router.put('/approveProduct/:id',[JWT.checkJwt],AdminProductController.approveProduct);
module.exports = router;