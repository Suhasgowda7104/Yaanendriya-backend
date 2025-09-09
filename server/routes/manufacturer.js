const express = require("express");
const manufacturerController = require("../controllers/manufacturerController");

const router = express.Router();

// Route to get all manufacturers
router.get("/manufacturers", manufacturerController.getAllManufacturers);
router.get("/:id/products", manufacturerController.getManufacturerProducts);
module.exports = router;