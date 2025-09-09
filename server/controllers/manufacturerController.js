const models = require('../models'); // Import all models
const bcrypt = require("bcrypt");
const Common = require('../utils/common');
const jwt = require("jsonwebtoken");
const { Sequelize, literal } = require("sequelize");

// Ensure Manufacturer model is correctly referenced from models
const Manufacturer = models.Manufacturer;

exports.getAllManufacturers = async (req, res) => {
  try {
    const manufacturers = await Manufacturer.findAll({
      attributes: ["id", "name", "image", "description"], // Select only necessary fields
      order: [["name", "ASC"]], // Sort manufacturers alphabetically
    });

    res.status(200).json({
      status: true,
      data: manufacturers,
    });
  } catch (error) {
    console.error("Error fetching manufacturers:", error);
    res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};

exports.getManufacturerById = async (req, res) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12; // Default 12 products per page
    const offset = (page - 1) * limit;

    // Find manufacturer and include associated products with pagination
    const manufacturer = await Manufacturer.findByPk(id, {
      attributes: ["id", "name", "image", "description"],
      include: [
        {
          model: models.Product,
          attributes: ["id", "name", "imageUrl", "price", "category"],
          limit,
          offset,
        },
      ],
    });

    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        message: "Manufacturer not found",
      });
    }

    // Count total products for pagination
    const totalProducts = await models.Product.count({
      where: { manufacturerId: id },
    });

    res.status(200).json({
      success: true,
      data: manufacturer,
      totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      currentPage: page,
    });
  } catch (error) {
    console.error("Error fetching manufacturer:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

exports.getManufacturerProducts = async (req, res) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const offset = (page - 1) * limit;

    // Find manufacturer and include paginated products with images and sub-category details
    const manufacturer = await models.Manufacturer.findByPk(id, {
      attributes: ["id", "name", "image", "description"],
      include: [
        {
          model: models.Product,
          as: "products",
          attributes: ["id", "name", "basePrice", "mrp", "stock"],
          limit,
          offset,
          include: [
            {
              model: models.ProductImage,
              attributes: ["url"],
              where: { isMain: true },
              required: false,
            },
            {
              model: models.Category,
              as: "SubCategory",
              attributes: ["id", "name"], // Fetch both sub-category ID and name
            }
          ],
        },
      ],
    });

    if (!manufacturer) {
      return res.status(404).json({ success: false, message: "Manufacturer not found" });
    }

    // Count total products
    const totalProducts = await models.Product.count({ where: { manufacturerId: id } });

    res.status(200).json({
      success: true,
      manufacturer: {
        id: manufacturer.id,
        name: manufacturer.name,
        image: manufacturer.image,
        description: manufacturer.description,
      },
      products: manufacturer.products.map((product) => ({
        id: product.id,
        name: product.name,
        basePrice: product.basePrice,
        mrp: product.mrp,
        stock: product.stock,
        imageUrl: product.ProductImages.length > 0 ? product.ProductImages[0].url : null,
        subCategory: product.SubCategory
          ? { id: product.SubCategory.id, name: product.SubCategory.name }
          : null, // Include subcategory ID and name
      })),
      totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      currentPage: page,
    });
  } catch (error) {
    console.error("❌ Error fetching manufacturer products:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};



