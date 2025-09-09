const express = require('express');
const CartController = require('../controllers/CartController');
const JWT = require('../middleware/jwt');
//const newlyaddedtechnicalresources = require('../controllers/technicalresourcecontroller')
const router = express.Router();


router.get("/summary", [JWT.checkJwt], CartController.getCartSummary);
router.get("/list", [JWT.checkJwt], CartController.getCartItems);

router.put("/update/:cartItemId", [JWT.checkJwt], CartController.updateCartItem);

router.post("/add", [JWT.checkJwt], CartController.addToCart);
router.post("/apply/coupon", [JWT.checkJwt], CartController.validateCoupon);
router.delete("/remove/coupon", [JWT.checkJwt], CartController.removeCoupon);

router.delete("/remove/:cartItemId", [JWT.checkJwt], CartController.removeCartItem);
module.exports = router;