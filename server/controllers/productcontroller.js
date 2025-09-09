const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const { Op, fn, col, literal } = require('sequelize');

exports.getAllCategories = async (req, res) => {
  try {
    const categories = await models.Category.findAll({
    });
    console.log("categories", categories);
    res.send({ status: true, data: categories });
  } catch (error) {
    res.status(500).json({ status: false, message: 'failed to get categories' });
  }
};


exports.getPopularProducts = async (req, res) => {
  try {
    const popularProducts = await models.Product.findAll({
      where: { isPopular: true },
      attributes: ["id", "name", "basePrice"], // Select required product fields
      include: [
        {
          model: models.Category,
          as: "SubCategory",
          attributes: ["id", "name"] // Include category name
        },
        {
          model: models.ProductImage,
          attributes: ["url"],
          limit: 1 // Fetch only one image per product
        },
      ],
      //order: [[models.OrderItem, 'quantity', 'DESC']], // Order by highest number of orders
      limit: 6 // Return only the top 10 popular products
    });

    // Format response
    const formattedProducts = popularProducts.map(product => ({
      id: product.id,
      title: product.name,
      category: product.SubCategory.name,
      categoryId: product.SubCategory.id,
      image: product.ProductImages.length > 0 ? product.ProductImages[0].url : null,
      mrp: product.mrp, // Assuming MRP is 20% higher than base price
      actualPrice: product.basePrice
    }));
    console.log("popular products,", formattedProducts);
    res.send({ status: true, data: formattedProducts });
  } catch (error) {
    console.error("Error fetching popular products:", error);
    res.status(500).json({ status: false, message: 'failed to fetch popular products' });
  }
};

exports.getTopRatedProducts = async (req, res) => {
  try {
    const topRatedProducts = await models.Product.findAll({
      //where condition isTopRated:true
      where: { isTopRated: true },
      attributes: ["id", "name", "basePrice"], // Select required product fields
      include: [
        {
          model: models.Category,
          as: "SubCategory",
          attributes: ["id", "name"] // Include category name
        },
        {
          model: models.ProductImage,
          attributes: ["url"],
          limit: 1 // Fetch only one image per product
        }

      ],
      // order: [[models.OrderItem, 'quantity', 'DESC']], // Order by highest number of orders
      limit: 6 // Return only the top 10 popular products
    });
    //  ],
    //   order: [[models.Review, "rating", "DESC"]], // Order by highest rating
    // limit: 6 // Return only the top 10 rated products
    //  });

    // Format response
    const formattedProducts = topRatedProducts.map(product => {
      //  const ratings = product.Reviews.map(review => review.rating); // Extract ratings
      //  const averageRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "N/A";

      return {
        id: product.id,
        title: product.name,
        category: product.SubCategory.name,
        categoryId: product.SubCategory.id,
        image: product.ProductImages.length > 0 ? product.ProductImages[0].url : null,
        mrp: product.mrp, // Assuming MRP is 20% higher than base price
        actualPrice: product.basePrice,
        //    averageRating: averageRating // Include average rating
      };

      // res.send({ status: true, data: topRatedProducts });
    });

    console.log("Top Rated Products:", formattedProducts);
    res.send({ status: true, data: formattedProducts });
  } catch (error) {
    console.error("Error fetching top-rated products:", error);
    res.status(500).json({ status: false, message: "Failed to fetch top-rated products" });
  }
};

exports.getAllBanners = async (req, res) => {
  try {
    // Fetch base image first
    const baseImage = await models.Banner.findOne({ where: { isBaseImage: true } });

    // Fetch other banner images (excluding base image)
    const bannerImages = await models.Banner.findAll({
      where: { isBaseImage: false, isActive: true },
      order: [["order", "ASC"]] // Sorting by order field
    });


    const banners = baseImage ? [baseImage, ...bannerImages] : bannerImages;

    res.send({ status: true, data: banners });
  } catch (error) {
    res.status(500).send({ status: false, message: "Failed to fetch banners", error: error.message });
  }
};



exports.getNewlyAddedProducts = async (req, res) => {
  try {
    let order = [['createdAt', 'DESC']]; // Order by createdAt

    const newlyAddedProducts = await models.Product.findAll({
      attributes: [
        "id", 
        "name", 
        "basePrice", 
        "mrp",           // Added mrp if required in the response
        "createdAt"      // Added createdAt to be used in ORDER BY
      ],
      include: [
        {
          model: models.Category,
          as: "SubCategory",
          attributes: ["id", "name"]
        },
        {
          model: models.ProductImage,
          attributes: ["url"],
          limit: 1
        },
        {
          model: models.Review, // Fetch reviews
          attributes: ["rating"],
          where: { isActive: true }, // Only consider active reviews
          required: false // Allow products without reviews
        }
      ],
      order: order,  // Order by createdAt field
      limit: 6       // Limit the result to 6 newly added products
    });

    // Format response
    const formattedProducts = newlyAddedProducts.map(product => {
      // Calculate average rating
      const ratings = product.Reviews.map(review => review.rating);
      const avgRating = ratings.length
        ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)
        : null;

      return {
        id: product.id,
        title: product.name,
        category: product.SubCategory.name,
        categoryId: product.SubCategory.id,
        image: product.ProductImages.length > 0 ? product.ProductImages[0].url : null,
        mrp: product.mrp,
        actualPrice: product.basePrice,
        avgRating: avgRating || "No Ratings", // Show message if no reviews
        totalReviews: ratings.length // Total number of reviews
      };
    });

    // Send response
    res.send({ status: true, data: formattedProducts });
    console.log("Newly added products with ratings", { data: formattedProducts });

  } catch (error) {
    console.error("Error fetching newly added products:", error);
    res.status(500).json({ status: false, message: "Failed to fetch newly added products" });
  }
};



exports.getProductsWithFilter = async (req, res) => {
  try {
    let { mainCategory, subcategories, productName, minPrice, maxPrice, page, limit, manufacturers, ...specFilters } = req.query;

    // Default values if not provided
    page = parseInt(page) || 1;
    limit = parseInt(limit) || 10;
    const offset = (page - 1) * limit;

    // Construct the filter conditions dynamically
    let whereCondition = { isActive: true }; // Fetch only active products

    // Handle multiple main categories
    let categoryConditions = [];
    if (mainCategory) {
      const mainCategoryIds = mainCategory.split(",").map(id => id.trim());
      categoryConditions.push({ parentCategoryId: { [Op.in]: mainCategoryIds } });
    }

    // Handle multiple subcategories
    if (subcategories) {
      const subcategoryIds = subcategories.split(",").map(id => id.trim());
      categoryConditions.push({ subCategoryId: { [Op.in]: subcategoryIds } });
    }

    // Combine category filters using OR (if either condition is true, product is included)
    if (categoryConditions.length > 0) {
      whereCondition[Op.or] = categoryConditions;
    }

    // Handle product name search (case-insensitive)
    if (productName) {
      whereCondition.name = { [Op.iLike]: `%${productName}%` };
    }

    // Handle price range filter
    if (minPrice && maxPrice) {
      whereCondition.basePrice = { [Op.between]: [parseFloat(minPrice), parseFloat(maxPrice)] };
    } else if (minPrice) {
      whereCondition.basePrice = { [Op.gte]: parseFloat(minPrice) };
    } else if (maxPrice) {
      whereCondition.basePrice = { [Op.lte]: parseFloat(maxPrice) };
    }

    //  Handle Manufacturer Filter
    if (manufacturers) {
      const manufacturerIds = manufacturers.split(",").map(id => id.trim());
      whereCondition.manufacturerId = { [Op.in]: manufacturerIds };
    }

    //  Handle Specification Filters (Stored in JSON Column)
    let specificationConditions = [];
    for (let key in specFilters) {
      if (specFilters[key]) {
        const values = specFilters[key].split(",").map(val => val.trim());
        specificationConditions.push({
          specification: {
            [Op.and]: [
              { [key]: { [Op.in]: values } } // Match key-value pairs in JSON
            ]
          }
        });
      }
    }

    // Count total products based on filters
    const totalProducts = await models.Product.count({
      where: {
        ...whereCondition,
        ...(specificationConditions.length > 0 ? { [Op.and]: specificationConditions } : {}),
      }
    });

    // Fetch products with pagination and filters
    const products = await models.Product.findAll({
      where: {
        ...whereCondition,
        ...(specificationConditions.length > 0 ? { [Op.and]: specificationConditions } : {}),
      },
      limit,
      offset,
      include: [
        { model: models.ProductImage, attributes: ["id", "url"], limit: 1 },
        { model: models.Category, as: "SubCategory", attributes: ["id", "name"] },
        { model: models.Review, attributes: ["rating"] },
        { model: models.Manufacturer, as: "manufacturer", attributes: ["id", "name"] }, // ✅ Include Manufacturer Data
      ],
    });

    if (!products.length) {
      return res.send({ status: false, message: "No products found." });
    }

    // Format response
    const formattedProducts = products.map(product => {
      const avgRating = product.Reviews.length
        ? (product.Reviews.reduce((acc, r) => acc + r.rating, 0) / product.Reviews.length).toFixed(1)
        : 0;

      return {
        id: product.id,
        name: product.name,
        category: product.SubCategory ? product.SubCategory.name : "Uncategorized",
        manufacturer: product.manufacturer ? product.manufacturer.name : "Unknown", // ✅ Include Manufacturer Name
        url: product.ProductImages.length ? product.ProductImages[0].url : null,
        basePrice: product.basePrice,
        mrp: product.mrp,
        stock: product.stock,
        isTopRated: product.isTopRated,
        isPopular: product.isPopular,
        overallRating: product.overallRating,
        rating: avgRating,
        reviewsCount: product.Reviews.length,
        description: product.description,
        specifications: product.specification, // Include specifications in response
      };
    });

    res.send({
      status: true,
      data: formattedProducts,
      totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      currentPage: page
    });

  } catch (error) {
    console.error("Error fetching products with filters:", error);
    res.status(500).send({ status: false, message: "Failed to fetch products." });
  }
};




exports.getCategoriesWithProductCount = async (req, res) => {
  try {
    const mainCategories = await models.Category.findAll({
      where: { parentId: null }, // Fetch only main categories
      attributes: ["id", "name"],
      include: [
        {
          model: models.Category, // Fetch subcategories
          as: "Subcategories", // 
          attributes: [
            "id",
            "name",
            // ✅ Correctly count products per subcategory
            [literal(`(SELECT COUNT(*) FROM "Products" WHERE "Products"."subCategoryId" = "Subcategories"."id")`), "productCount"]
          ]
        }
      ]
    });

    res.send({ status: true, data: mainCategories });

  } catch (error) {
    console.error("Error fetching categories with subcategories and product count:", error);
    res.status(500).send({ status: false, message: "Failed to fetch categories." });
  }
};


// const { Op, fn, col } = require("sequelize");
// const models = require("../models"); // Ensure correct path to models

exports.getSubcategoriesForCategories = async (req, res) => {
  try {
    let { categoryIds } = req.body.data; // Accept category IDs in request body

    if (!categoryIds || !Array.isArray(categoryIds) || categoryIds.length === 0) {
      return res.status(400).send({ status: false, message: "Invalid category IDs" });
    }

    // Fetch main categories
    const mainCategories = await models.Category.findAll({
      where: { id: { [Op.in]: categoryIds } },
      attributes: ["id", "name"]
    });

    // Fetch subcategories where parentId is in selected categories
    const subcategories = await models.Category.findAll({
      where: { parentId: { [Op.in]: categoryIds } },
      attributes: [
        "id",
        "name",
        "parentId",
        [fn("COUNT", col("SubCategoryProducts.id")), "productCount"] // Specify alias
      ],
      include: [
        {
          model: models.Product,
          as: "SubCategoryProducts", // Specify alias to avoid conflict
          attributes: [], // Exclude product attributes to avoid GROUP BY issues
        },
      ],
      group: ["Category.id"],
      raw: true
    });

    // Group subcategories under their respective main categories
    const formattedData = mainCategories.map(mainCategory => ({
      id: mainCategory.id,
      name: mainCategory.name,
      subcategories: subcategories
        .filter(subcat => subcat.parentId === mainCategory.id)
        .map(subcat => ({
          id: subcat.id,
          name: subcat.name,
          productCount: subcat.productCount || 0,
        }))
    }));

    res.send({ status: true, data: formattedData });

  } catch (error) {
    console.error("Error fetching subcategories:", error);
    res.status(500).send({ status: false, message: "Failed to fetch subcategories." });
  }
};



// exports.getProductDetails = async (req, res) => {
//   try {
//     const { productId } = req.query;

//     const product = await models.Product.findOne({
//       where: { id: productId, isActive: true },
//       include: [
//         {
//           model: models.Category,
//           attributes: ["id", "name"],
//         },
//         {
//           model: models.Manufacturer,
//           as: "manufacturer",
//           attributes: ["id", "name"],
//         },
//         {
//           model: models.ProductImage,
//           as: "ProductImages", 
//           attributes: ["id", "url", "isMain"],
//         },
//         {
//           model: models.Review,
//           as: "Reviews",
//           attributes: ["id", "rating", "comment", "createdAt"],
//           include: [
//             {
//               model: models.User, // Assuming there's a User model
//               attributes: ["id", "name"], // Fetch user name
//             },
//           ],
//         },
//       ],
//     });

//     if (!product) {
//       return res.status(404).send({ status: false, message: "Product not found" });
//     }

//     const mainImage = product.ProductImages.find(img => img.isMain) || null;
//     let subImages = product.ProductImages.map(img => img.url);

//     // Process reviews
//     const formattedReviews = product.Reviews.map(review => ({
//       rating: review.rating,
//       comment: review.comment,
//       reviewerName: review.User ? review.User.name : "Anonymous",
//       reviewDate: new Date(review.createdAt).toLocaleDateString("en-US", {
//         year: "numeric",
//         month: "long",
//         day: "numeric",
//       }),
//     }));

//     res.send({
//       status: true,
//       data: {
//         id: product.id,
//         name: product.name,
//         description: product.description,
//         basePrice: product.basePrice,
//         mrp: product.mrp,
//         stock: product.stock,
//         overallRating: product.overallRating,
//         category: product.Category ? product.Category.name : null,
//         manufacturer: product.manufacturer ? product.manufacturer.name : null,
//         datasheet: product.datasheet,
//         mainImage: mainImage ? mainImage.url : null,
//         subImages: subImages,
//         reviews: formattedReviews, // Send formatted reviews
//       },
//     });
//   } catch (error) {
//     console.error("Error fetching product details:", error);
//     res.status(500).send({ status: false, message: "Internal server error" });
//   }
// };


exports.getProductDetails = async (req, res) => {
  try {
    const { productId } = req.query;

    const product = await models.Product.findOne({
      where: { id: productId, isActive: true },
      include: [
        {
          model: models.Category,
          as: "SubCategory",
          attributes: ["id", "name"],

        },
        {
          model: models.Manufacturer,
          as: "manufacturer",
          attributes: ["id", "name"],
        },
        {
          model: models.ProductImage,
          attributes: ["id", "url", "isMain"],
        },
        {
          model: models.Review,
          attributes: ["id", "rating", "comment", "createdAt","isActive"],// included isActive
          where: { isActive: true}, // ✅ Only fetch active reviews
          required: false, // ✅ Still return product if no reviews
          include: [
            {
              model: models.User, // Fetch user details
              attributes: ["id", "name"],
            },
          ],
        },
        {
          model: models.Product,
          as: "linkedProducts",
          attributes: ["id", "name", "basePrice", "mrp"],
          through: { attributes: [] }, // Exclude junction table attributes
          include: [
            {
              model: models.Category,
              as: "SubCategory",
              attributes: ["name"],
            },
            {
              model: models.ProductImage,
              attributes: ["url"],
              where: { isMain: true }, // Get only the main product image
              required: false,
            },
          ],
        },
      ],
    });

    if (!product) {
      return res.status(404).send({ status: false, message: "Product not found" });
    }

    // Process Ratings
    const reviews = product.Reviews || [];
    const totalReviews = reviews.length;
    let totalRating = 0;
    const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    // Format Reviews
    const reviewList = reviews.map(review => {
      totalRating += review.rating;
      ratingCounts[review.rating] = (ratingCounts[review.rating] || 0) + 1;

      return {
        reviewerName: review.User ? review.User.name : "Anonymous",
        rating: review.rating,
        comment: review.comment,
        reviewDate: new Date(review.createdAt).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      };
    });

    // Calculate Average Rating
    const averageRating = totalReviews > 0 ? (totalRating / totalReviews).toFixed(1) : 0;

    // Generate Rating Summary
    const ratingSummary = [];
    for (let i = 5; i >= 1; i--) {
      ratingSummary.push({
        stars: i,
        count: ratingCounts[i] || 0,
        percentage: totalReviews > 0 ? ((ratingCounts[i] || 0) / totalReviews) * 100 : 0,
      });
    }

    // Get Product Images
    const mainImage = product.ProductImages.find(img => img.isMain) || null;
    const subImages = product.ProductImages.map(img => img.url);

    // Format Linked Products
    const linkedProducts = product.linkedProducts.map(lp => ({
      id: lp.id,
      name: lp.name,
      category: lp.SubCategory ? lp.SubCategory.name : null,
      image: lp.ProductImages.length > 0 ? lp.ProductImages[0].url : null, // Main Image
      basePrice: lp.basePrice,
      mrp: lp.mrp,
    }));

    res.send({
      status: true,
      data: {
        id: product.id,
        name: product.name,
        description: product.description,
        specification: product.specification,
        basePrice: product.basePrice,
        mrp: product.mrp,
        stock: product.stock,
        overallRating: parseFloat(averageRating),
        category: product.SubCategory ? product.SubCategory.name : null,
        categoryId: product.SubCategory ? product.SubCategory.id : null,
        manufacturerId: product.manufacturer ? product.manufacturer.id : null,
        manufacturer: product.manufacturer ? product.manufacturer.name : null,
        datasheet: product.datasheet,
        mainImage: mainImage ? mainImage.url : null,
        subImages: subImages,
        reviews: {
          totalReviews,
          averageRating: parseFloat(averageRating),
          ratings: ratingSummary,
          reviewList, // Updated review list with user details
        },
        linkedProducts, // Include linked products
      },
    });
  } catch (error) {
    console.error("Error fetching product details:", error);
    res.status(500).send({ status: false, message: "Internal server error" });
  }
};



exports.getProductDiscounts = async (req, res) => {
  try {
    const { productId } = req.query;

    if (!productId) {
      return res.status(400).send({ status: false, message: "Product ID is required" });
    }

    const discounts = await models.DiscountTable.findAll({
      where: {
        productId,
        isActive: true,
      },
      order: [["minQuantity", "DESC"]], // Sort by minQuantity in ascending order
    });

    if (!discounts.length) {
      return res.send({ status: true, data: [], message: "No discounts available for this product" });
    }

    res.send({
      status: true,
      data: discounts.map(d => ({
        id: d.id,
        name: d.name,
        type: d.type,
        value: d.value,
        minQuantity: d.minQuantity,
        maxQuantity: d.maxQuantity,
      })),
    });
  } catch (error) {
    console.error("Error fetching product discounts:", error);
    res.status(500).send({ status: false, message: "Internal server error" });
  }
};

exports.addReview = async (req, res) => {
  try {
    const userId = res.locals.jwtPayload.userId; // Extract user ID from JWT
    //const userId = '88194eae-8b56-4d24-957f-3fbe81ab65d0';
    const { productId, rating, comment } = req.body.data;

    // Validate required fields
    if (!productId || !rating) {
      return res.status(400).send({ status: false, message: "Product ID and rating are required" });
    }

    // Ensure rating is between 1 and 5
    if (rating < 1 || rating > 5) {
      return res.status(400).send({ status: false, message: "Rating must be between 1 and 5" });
    }

    // Check if the product exists
    const product = await models.Product.findByPk(productId);
    if (!product) {
      return res.status(404).send({ status: false, message: "Product not found" });
    }

    // Create the review
    const newReview = await models.Review.create({
      userId,
      productId,
      rating,
      comment: comment || "", // Default empty string if no comment
      isActive: true,
    });

    res.send({
      status: true,
      message: "Review added successfully",
      data: newReview,
    });
  } catch (error) {
    console.error("Error adding review:", error);
    res.status(500).send({ status: false, message: "Internal server error" });
  }
};

exports.getProductSpecificationFilter = async (req, res) => {
  try {
    const products = await models.Product.findAll({
      attributes: ["specification"], // Fetch only the specification field
    });

    if (!products || products.length === 0) {
      return res.status(404).json({ success: false, message: "No products found" });
    }

    let specMap = {};

    // Loop through each product's specifications
    products.forEach((product) => {
      if (product.specification) {
        Object.keys(product.specification).forEach((key) => {
          if (!specMap[key]) {
            specMap[key] = new Set(); // Using Set to avoid duplicate values
          }
          specMap[key].add(product.specification[key]);
        });
      }
    });

    // Convert sets to arrays
    const formattedSpecifications = Object.keys(specMap).map((key) => ({
      key,
      values: Array.from(specMap[key]),
    }));

    res.status(200).json({ status: true, specifications: formattedSpecifications });
  } catch (error) {
    console.error("Error fetching specifications:", error);
    res.status(500).json({ status: false, message: "Internal Server Error" });
  }
};

// Example of a new API endpoint in your controller
// controllers/productcontroller.js

exports.getFeaturedProducts = async (req, res) => {
  try {
    const featuredProducts = await models.Product.findAll({
      where: {
        isFeatured: true,
        isActive: true,
      },
      attributes: ['id', 'name'],
      include: [
        {
          model: models.ProductImage,
          attributes: ['url'],
          where: {
            isMain: true,
            isActive: true
          },
          required: false, // Include products even if they have no main image
          limit: 1
        }
      ],
      limit: 4 // Limit to 4 featured products,
    });

    // Flatten image for frontend usage
    const responseData = featuredProducts.map(product => ({
      id: product.id,
      name: product.name,
      basePrice: product.basePrice,
      mrp: product.mrp,
      imageUrl: product.ProductImages?.[0]?.url || null
    }));

    res.json({ status: true, data: responseData });
  } catch (error) {
    console.error("Error fetching featured products:", error);
    res.status(500).json({
      status: false,
      message: "Failed to fetch featured products",
      error: error.message,
    });
  }
};
