const express = require('express');
const AdminControllers = require('../controllers/AdminController');
const authMiddleware = require('../middleware/authmiddleware');
const JWT = require('../middleware/jwt');

const router = express.Router();

//Categories
router.get('/AllCategories', [JWT.checkJwt], AdminControllers.getAllCategories);
router.post('/AddNewCategory', [JWT.checkJwt], AdminControllers.addCategory);
router.put('/updateCategory/:id', AdminControllers.updateCategory);
router.delete('/deleteCategory/:id', AdminControllers.deleteCategory);
//Partners
router.get('/AllPartners',AdminControllers.getAllPartners);
router.post('/AddNewPartner',AdminControllers.addPartner);
router.put('/updatePartner/:id',AdminControllers.updatePartner);
router.delete('/deletePartner/:id',AdminControllers.deletePartner);

router.get("/users", AdminControllers.getUsers);
router.get("/buyers", AdminControllers.getBuyers);
router.put("/updateBuyerStatus/:id", AdminControllers.updateBuyerStatus);
router.delete("/deleteBuyer/:id", AdminControllers.deleteBuyer);

// Seller management routes
router.get("/sellers", AdminControllers.getSellers);
router.post("/addSeller", AdminControllers.addSeller);
router.put("/updateSellerStatus/:id", AdminControllers.updateSellerStatus);
router.delete("/deleteSeller/:id", AdminControllers.deleteSeller);
router.get("/seller/:id/products/count", AdminControllers.getSellerProductsCount);

router.get("/orders",[JWT.checkJwt], AdminControllers.getOrders);
router.get("/orders/:id/items", [JWT.checkJwt], AdminControllers.getOrderItems);
router.put("/orders/:id", AdminControllers.updateOrderStatus);
router.put("/orders/:id/status", AdminControllers.updateOrderStatus);
router.get("/manufacturer", [JWT.checkJwt],AdminControllers.getManufacturer);
router.get("/technicalresource", AdminControllers.getTechnicalResources);
router.get("/technicalresource/:id", AdminControllers.getTechnicalResourceById);
router.get("/resourceTypeDropdown", AdminControllers.getResourceTypeDropdown);
router.get("/resourceCategoryDropdown", AdminControllers.getResourceCategoryDropdown);
router.get('/productById/:id',AdminControllers.getProductDetails);

router.post("/users", AdminControllers.createUser);
router.post("/manufacturer",[JWT.checkJwt], AdminControllers.addManufacturer);
router.post("/technicalresource", AdminControllers.addTechnicalResource);

router.put("/users/:id", AdminControllers.updateUser);
router.put("/manufacturer/:id",  AdminControllers.updateManufacturer);
router.put("/technicalresource/:id", AdminControllers.updateTechnicalResource);

router.delete("/users/:id", AdminControllers.deleteUser);
router.delete("/manufacturer/:id",  AdminControllers.deleteManufacturer);
router.delete("/technicalresource/:id", AdminControllers.deleteTechnicalResource);

// ResourceCategory routes
router.get("/resourceCategories", AdminControllers.getAllResourceCategories);
router.get("/resourceCategory/:id", AdminControllers.getResourceCategoryById);
router.post("/resourceCategory", AdminControllers.addResourceCategory);
router.put("/resourceCategory/:id", AdminControllers.updateResourceCategory);
router.delete("/resourceCategory/:id", AdminControllers.deleteResourceCategory);

router.get("/allBanners", AdminControllers.getAllBanners);
router.post("/addBanner", AdminControllers.addBanner);
router.put("/updateBanner/:id", AdminControllers.updateBanner);
router.delete("/deleteBanner/:id", AdminControllers.deleteBanner);

router.get('/rolesDropdown',AdminControllers.getRoleDropdown);
router.post('/login', AdminControllers.adminLogin);
router.post('/register', AdminControllers.adminRegistration);

router.get('/paymentgatway', AdminControllers.getAllPaymentGateway);
router.post('/newpaymentgatway', AdminControllers.addPaymentGateway);  
router.put("/updatePaymentGateway/:id", AdminControllers.updatePaymentGateway);
router.delete("/deletePaymentGateway/:id", AdminControllers.deletePaymentGateway);

router.get('/paymenthistory', [JWT.checkJwt],AdminControllers.getAllPaymentHistory);

router.post('/AdminRegistration', AdminControllers.adminRegistration);
router.post('/AdminLogin', AdminControllers.adminLogin);
router.get('/getAdminProfile', AdminControllers.getAdminProfile);
router.put('/updateAdminProfile', [JWT.checkJwt], AdminControllers.updateAdminProfile);

router.post('/resetPassword', authMiddleware,AdminControllers.resetPassword);
router.get('/toprated/products',[JWT.checkJwt], AdminControllers.getTopRatedProducts);
router.get('/popular/products',[JWT.checkJwt], AdminControllers.getPopularProducts);
router.get('/topsellers',[JWT.checkJwt], AdminControllers.getTopSellers);

router.put('/approveCategory/:id', AdminControllers.approveCategory);
router.get('/getAllAppliedCoupons', AdminControllers.getAllAppliedCoupons);

router.get('/CategoryDropdown',AdminControllers.CategoryDropdown)

// Coupon Code routes
router.get('/couponcode', AdminControllers.getAllCouponCodes);
router.get('/couponcode/:id', AdminControllers.getCouponCodeById);
router.post('/couponcode', AdminControllers.addCouponCode);
router.put('/couponcode/:id', AdminControllers.updateCouponCode);
router.delete('/couponcode/:id', AdminControllers.deleteCouponCode);

router.get("/featured/products", [JWT.checkJwt], AdminControllers.getFeaturedProducts);


//FAQs
router.post('/AddQuestion', AdminControllers.AddQuestion);
router.get('/getQuestionList', AdminControllers.getQuestionList);
router.put('/updateQuestion/:id', AdminControllers.updateQuestion);
router.delete('/deleteQuestion/:id', AdminControllers.deleteQuestion);

//Settings

router.post('/addSettings',  [JWT.checkJwt],AdminControllers.AddSettings);
router.put('/updateSettings/:id',  [JWT.checkJwt],AdminControllers.updateSettings);
router.get('/getSettings', AdminControllers.getSettings);
router.get('/settings/:id',[JWT.checkJwt], AdminControllers.getSettingById);
router.put('/deleteSettings/:id', AdminControllers.deleteSettings);

//Warehouse
router.get('/warehouses', [JWT.checkJwt], AdminControllers.getAllWarehouses);
router.get('/warehouse/:id', [JWT.checkJwt], AdminControllers.getWarehouseById);
router.post('/warehouse', [JWT.checkJwt], AdminControllers.addWarehouse);
router.put('/warehouse/:id', [JWT.checkJwt], AdminControllers.updateWarehouse);
router.delete('/warehouse/:id', [JWT.checkJwt], AdminControllers.deleteWarehouse);

//Review
router.get('/reviews/:productId', AdminControllers.getReviewsByProduct);
router.put('/reviews/:id', AdminControllers.updateReview);

//razorpay api's
router.post('/addRazorpay',  [JWT.checkJwt],AdminControllers.addRazorpay);
router.put('/updateRazorpay/:id',  [JWT.checkJwt],AdminControllers.updateRazorpay);
router.get('/getRazorpayDetails', AdminControllers.getRazorpayDetails);
router.put('/deleteRazorpay/:id', AdminControllers.deleteRazorpay);

module.exports = router;
