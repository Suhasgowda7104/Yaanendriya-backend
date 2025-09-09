const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const { Op, fn, col, literal, where } = require('sequelize');
const { response } = require('express');


exports.getProductList = async (req, res) => {
  try {

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const offset = (page - 1) * limit;


    const role = res.locals.jwtPayload?.role;
    const userId = res.locals.jwtPayload.userId;
    let filterConditions = { isActive: true };
    if (role == "seller") {
      filterConditions["createdBy"] = userId;
    }
    if (req.query.filterForm) {
      const filter = JSON.parse(decodeURIComponent(req.query.filterForm));

      if (filter?.selectedCategory) { filterConditions["parentCategoryId"] = filter?.selectedCategory; }
      if (filter?.selectedSubCategory) { filterConditions["subCategoryId"] = filter?.selectedSubCategory; }
      if (filter?.selectedManufacturer) { filterConditions["manufacturerId"] = filter?.selectedManufacturer; }
      if (filter?.selectedSeller) { filterConditions["sellerId"] = filter?.selectedSeller; }
    }
    const totalCount = await models.Product.findAll({
      where: {
        [Op.and]: filterConditions,
      },
      include: [
        {
          model: models.ProductImage,
          attributes: ["id", "url", "isMain", "type"]
        },
        {
          model: models.Category,
          as: "MainCategory",
          attributes: ["id", "name"],

        },
        {
          model: models.Category,
          as: "SubCategory",
          attributes: ["name"],
        },
        {
          model: models.User,
          attributes: ["id", "name"],
        },
        {
          model: models.Manufacturer,
          as: "manufacturer",
          attributes: ["id", "name"],
        },
        {
          model: models.DiscountTable,
          attributes: ["id", "minQuantity", "maxQuantity", "value"]
        }
      ],

    });
    console.log("Total Count:", totalCount);

    const productList = await models.Product.findAll({
      where: {
        [Op.and]: filterConditions,
      },
      include: [
        {
          model: models.ProductImage,
          attributes: ["id", "url", "isMain", "type"]
        },
        {
          model: models.Category,
          as: "MainCategory",
          attributes: ["id", "name", "sellerStatus"],

        },
        {
          model: models.Category,
          as: "SubCategory",
          attributes: ["name"],
        },
        {
          model: models.User,
          attributes: ["id", "name"],
        },
        {
          model: models.Manufacturer,
          as: "manufacturer",
          attributes: ["id", "name"],
        },
        {
          model: models.DiscountTable,
          attributes: ["id", "minQuantity", "maxQuantity", "value"]
        }
      ],
      offset: offset,
      limit: limit,
      order: [["createdAt", "DESC"]],

    });

    if (productList.length > 0) {
      res.send({ status: true, data: productList, totalCount: totalCount.length });
    } else {
      res.send({ status: false, message: "There are no products" });
    }
  } catch (error) {
    console.error(" Error:", error.message);
    res.status(500).send({ status: false, message: "Internal Server Error" }); // Proper error handling
  }
};


exports.saveProduct = async (req, res) => {

  try {
    req.body.createdBy = res.locals.jwtPayload?.role;
    const userId = res.locals.jwtPayload.userId;
    const data = req.body;
    fileType = data.uploadedImages[0]?.file;
    const role = res.locals.jwtPayload.role;
    data.createdBy = userId;
    if (role === "seller") {
      data.isAdminApproved = false;
    } else {
      data.isAdminApproved = true;
    }

    const product = await models.Product.create(data, { returning: ['id'] });

    if (product.id && data.uploadedImages.length > 0) {
      const prodImages = data.uploadedImages.map(img => ({
        productId: product.id,
        url: img.url,
        type: 'image',
        isMain: img.isMain,
        isActive: true
      }));
      const ProductImage = await models.ProductImage.bulkCreate(prodImages);
      if (product.id && data.youtubeEmbedCode) {
        const prodVideo = {
          productId: product.id,
          url: data.youtubeEmbedCode,
          type: 'video',
          isMain: false,
          isActive: true
        };
        const ProductImage = await models.ProductImage.create(prodVideo);
      }


      if (product.id && data.discountRange) {
        const discountDaata = data.discountRange.map(discount => ({
          productId: product.id,
          name: product.name,
          minQuantity: discount.min,
          maxQuantity: discount.max,
          type: 'fixed',
          value: discount.price,
          isActive: true,
          categoryId: data.parentCategoryId
        }));
        const insertedDiscounts = await models.DiscountTable.bulkCreate(discountDaata);
      }

      if (ProductImage || insertedDiscounts) {
        res.send({ status: true, message: "product saved successfully" });
      } else {
        res.send({ status: false, message: "unable to save product" });
      }
    }
  } catch (error) {
    console.log(" unable save product" + error.message)
  }
}



exports.categoryDropdown = async (req, res) => {
  try {
    const category = await models.Category.findAll({
      where: { parentId: null },
      attributes: ['id', 'name']
    });

    if (category) {
      res.send({ status: true, data: category })
    } else {
      res.send({ status: true, message: "there is no categories" })
    }
  } catch (error) {
    console.log("error fetching subcategory" + error.message);
  }
}

exports.subCategoryDropdown = async (req, res) => {

  try {

    const categoryId = req.params.categoryId;
    const subcategory = await models.Category.findAll({
      where: { parentId: categoryId },
      attributes: ['id', 'name']
    });

    if (subcategory) {
      res.send({ status: true, data: subcategory })
    } else {
      res.send({ status: true, message: "there is no categories" })
    }
  } catch (error) {
    console.log("error fetching subcategory" + error.message);
  }
}


exports.sellerSearch = async (req, res) => {

  try {
    const email = req.params.event;
    const seller = await models.User.findAll({
      where: { role: 'seller', email: { [Op.iLike]: `%${email}%` } },
      attributes: ['id', 'name']
    });

    if (seller) {
      res.send({ status: true, data: seller })
    } else {
      res.send({ status: true, message: "there is no categories" })
    }
  } catch (error) {
    console.log("error fetching subcategory" + error.message);
  }
}


exports.manufacturerSearch = async (req, res) => {

  try {
    const name = req.params.event;
    const manufacturer = await models.Manufacturer.findAll({
      name: { [Op.like]: `%${name}%` },
      attributes: ['id', 'name']
    });

    if (manufacturer) {
      res.send({ status: true, data: manufacturer })
    } else {
      res.send({ status: true, message: "there is no categories" })
    }
  } catch (error) {
    console.log("error fetching subcategory" + error.message);
  }
}
exports.deleteProduct = async (req, res) => {

  try {
    const productId = req.body.id;
    const product = await models.Product.findOne({ where: { id: productId } });


    if (product) {
      await models.Product.update({ isActive: false }, { where: { id: productId } });
      res.send({ status: true, message: "Product deactivated successfully" });
    } else {
      res.send({ status: false, message: "Product not found" });
    }
  } catch (error) {
    console.error("Error updating product:", error);

  }

};


exports.manufacturerDropdownById = async (req, res) => {

  try {
    const id = req.params.id;
    const manufacturer = await models.Manufacturer.findAll({
      where: { id: id },
      attributes: ['id', 'name']
    });

    if (manufacturer) {
      res.send({ status: true, data: manufacturer })
    } else {
      res.send({ status: true, message: "there is no categories" })
    }
  } catch (error) {
    console.log("error fetching subcategory" + error.message);
  }
}

exports.sellerDropdownById = async (req, res) => {

  try {
    const id = req.params.id;
    const seller = await models.User.findAll({
      where: { id: id },
      attributes: ['id', 'name']
    });

    if (seller) {
      res.send({ status: true, data: seller })
    } else {
      res.send({ status: true, message: "there is no categories" })
    }
  } catch (error) {
    console.log("error fetching subcategory" + error.message);
  }
};


exports.addDiscountToProduct = async (req, res) => {
  try {
    const data = req.body.data;

    if (!Array.isArray(data) || data.length === 0) {
      console.log("Data is not an array:", typeof data, data);
      return res.status(400).send({ status: false, message: "Invalid data format" });
    }


    for (const discount of data) {
      console.log("Processing discount for product:", discount.productId);

      // Check if a discount already exists that overlaps the new range
      const discountExist = await models.DiscountTable.findOne({
        where: {
          productId: discount.productId, // Correct casing
          [Op.or]: [
            {
              minQuantity: { [Op.lte]: discount.maxQuantity },
              maxQuantity: { [Op.gte]: discount.minQuantity },
            },
          ],
        },
      });

      if (discountExist) {
        return res.send({
          status: false,
          message: `Discount for product ${discount.name} overlaps an existing record.`,
        });
      }
    }

    // If no overlaps, insert all discounts
    const insertedDiscounts = await models.DiscountTable.bulkCreate(data);

    if (insertedDiscounts) {
      return res.send({ status: true, message: "Discount added successfully" });
    } else {
      return res.status(500).send({ status: false, message: "Unable to add discount" });
    }
  } catch (error) {
    console.error("Error adding discount:", error);
    res.status(500).send({ status: false, message: "Internal server error" });
  }
};


exports.getDiscountList = async (req, res) => {


  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const totalCount = await models.DiscountTable.findAll({
      where: { isActive: true },
      include: [
        {
          model: models.Product,
          attributes: ["name"]
        },
        {
          model: models.Category,
          attributes: ["name"]
        }
      ]
    }
    );
    const discountList = await models.DiscountTable.findAll({
      where: { isActive: true },
      include: [
        {
          model: models.Product,
          attributes: ["name"]
        },
        {
          model: models.Category,
          attributes: ["name"]
        }
      ],
      offset: offset,
      limit: limit,
      order: [["createdAt", "DESC"]],

    }
    );

    if (discountList) {
      res.send({ status: true, data: discountList, totalCount: totalCount });
    } else {
      res.send({ status: false, message: "there is no discount data" })
    }
  }
  catch (error) {
    console.log(" unable to fetch Disount list" + error.message);
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const active = !req.body.data.isActive;

    const updateDiscount = await models.DiscountTable.update(
      { isActive: active },
      { where: { id: req.body.data.id } }
    );
    if (updateDiscount) {
      res.send({ status: true, message: "your status updated" });
    } else {
      res.send({ status: false, message: "unable to update" });
    }
  } catch (error) {
    console.log(" unable to update" + error.message);
  }
};



exports.deleteDisount = async (req, res) => {
  try {
    const active = false;
    const updateDiscount = await models.DiscountTable.update(
      { isActive: active },
      { where: { id: req.body.data.id } }
    );

    if (updateDiscount) {
      res.send({ status: true, message: "discount deleted" });
    } else {
      res.send({ status: false, message: "unable to update" });
    }
  } catch (error) {
    console.log(" unable to update" + error.message);
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const id = req.params.id;
    const data = req.body;
    const product = await models.Product.findOne({ where: { id: id } });

    if (!product) {
      return res.send({ status: false, message: "Product not found" });
    }

    const updateProduct = await models.Product.update(data, { where: { id: id } });

    if (updateProduct) {

      if (data.uploadedImages && data.uploadedImages.length > 0) {

        // Step 1: Delete all existing images for this product
        await models.ProductImage.destroy({
          where: { productId: product.id }
        });

        // Step 2: Create all new images
        const imagesToInsert = data.uploadedImages.map(img => ({
          productId: product.id,
          url: img.url,
          type: 'image',
          isMain: img.isMain,
          isActive: true
        }));

        await models.ProductImage.bulkCreate(imagesToInsert);
        if (product.id && data.youtubeEmbedCode) {
          const prodVideo = {
            productId: product.id,
            url: data.youtubeEmbedCode,
            type: 'video',
            isMain: false,
            isActive: true
          };
          const ProductImage = await models.ProductImage.create(prodVideo);
        }
      }


      // Handle Discount Range
      if (data.discountRange && data.discountRange.length > 0) {
        // Optional: Delete old discount ranges first
        await models.DiscountTable.destroy({
          where: { productId: product.id }
        });

        const discountData = data.discountRange.map(discount => ({
          productId: product.id,
          name: product.name,
          minQuantity: discount.min,
          maxQuantity: discount.max,
          type: 'fixed',
          value: discount.price,
          isActive: true,
          categoryId: data.parentCategoryId
        }));

        await models.DiscountTable.bulkCreate(discountData);
      }

      return res.send({ status: true, message: "Product updated successfully!" });
    } else {
      return res.send({ status: false, message: "Unable to update" });
    }
  } catch (error) {
    console.log("Unable to upload " + error.message);
    return res.status(500).send({ status: false, message: "Server error" });
  }
};

exports.getInvoiceNumber = async (req, res) => {
  try {
    let invoiceNo = "";
    const currentYear = new Date().getFullYear().toString();
    const invoice = await models.InvoiceMaster.findOne({ where: { year: currentYear } });
    if (invoice) {
      invoiceNo = "INV" + invoice.invoiceNumber;

      const updatedNo = invoice.invoiceNumber + 1;
      await models.InvoiceMaster.update({ invoiceNumber: updatedNo }, { where: { year: currentYear } });

      res.send({ status: true, invoieNumber: invoiceNo });

    } else {
      res.send({ sstatus: false, message: "need to add invoce record for currect year" })
    }
  } catch (error) {
    console.log("there is no data " + error.message);
  }
}

exports.approveProduct = async (req, res) => {
  try {
    const productId = req.params.id;

    const status = await models.Product.update({ isAdminApproved: true }, { where: { id: productId } });
    if (status) {
      res.send({ status: true, message: "Product Approved successfully!" });
    } else {
      {
        res.send({ status: false, message: "unable to Approve!" });
      }
    }
  } catch (error) {

  }
}