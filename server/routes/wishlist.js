const express = require('express');
const WishlistController = require('../controllers/WishlistController');
const JWT = require('../middleware/jwt');
const router = express.Router();


router.get("/list", [JWT.checkJwt], WishlistController.getWishlist);

router.put("/add", [JWT.checkJwt], WishlistController.addToWishlist);

router.post("/remove", [JWT.checkJwt], WishlistController.removeFromWishlist);
module.exports = router;