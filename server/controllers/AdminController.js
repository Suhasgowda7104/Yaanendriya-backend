const models = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const express = require('express');
const zlib = require('zlib');
const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');
const Common = require('../utils/common');
const bcrypt = require('bcryptjs');
const jwt = require("jsonwebtoken");

exports.getAllCategories = async (req, res) => {
    try {
        const role = res.locals.jwtPayload.role;
        let whereCondition = { isActive: true };
    
        if (role === "seller") {
           whereCondition["createdBy"] = role;
        }
    
        const categories = await models.Category.findAll({
            where: whereCondition,
            include: [
                {
                    model: models.Category,
                    as: 'Subcategories'
                }
            ],
        
        });
    
      res.send({message: "Categories fetched successfully",data: categories});
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
    
};
exports.CategoryDropdown = async (req, res) => {
    try {
        let whereCondition = { isActive: true,parentId:null };
        
        const categories = await models.Category.findAll({
            where: whereCondition,
            attribute:["id","name"]        
        });
     res.send({status:true,message: "Categories fetched successfully",data: categories});
    } catch (err) {
        res.send(Common.formatError(err.error));
    }
}
exports.addCategory = async (req, res) => {
    try {

        if ('id' in req.body) {
            delete req.body.id;
          }
      req.body.createdBy = res.locals.jwtPayload.role;
  
      if (req.body.createdBy === "seller") {
        req.body.sellerStatus = false;
        req.body.createdBy = "seller";
      } else {
        req.body.sellerStatus = true;
      }
  
      // Create the new category
      const newCategory = await models.Category.create(req.body);
  
      return res.status(201).json({
        message: "Category created successfully",
        data: newCategory
      });
    } catch (err) {
      console.log(err);
      res.send(err.message);
    }
  };
  
exports.updateCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        const { name, description, parentId, isActive } = req.body;
        
        // Find the category first
        const category = await models.Category.findByPk(categoryId);
        
        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }
        
        // Update the category
        await category.update({
            name,
            description,
            parentId,
            isActive
        });
        
        return res.status(200).json({
            message: "Category updated successfully",
            data: category
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.deleteCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        
        // Find the category first
        const category = await models.Category.findByPk(categoryId);
        
        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }
        
        // Delete the category
        await category.destroy();
        
        return res.status(200).json({
            message: "Category deleted successfully"
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

// Partner Admin Controller
exports.getAllPartners = async (req, res) => {
    try {
        // Extract and parse pagination params
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        // Get total count for frontend pagination
        const totalCount = await models.Partner.count();

        // Fetch paginated partners
        const partners = await models.Partner.findAll({
            offset,
            limit
        });

        return res.status(200).json({
            message: "Partners fetched successfully",
            data: partners,
            totalCount
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.addPartner = async (req, res) => {
    try {
        const { name, imageUrl, isActive, externalUrl } = req.body;
        
        // Create the new partner
        const newPartner = await models.Partner.create({
            name,
            imageUrl,
            isActive: isActive !== undefined ? isActive : true,
            externalUrl
        });
        
        return res.status(201).json({
            message: "Partner created successfully",
            data: newPartner
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.updatePartner = async (req, res) => {
    try {
        const partnerId = req.params.id;
        const { name, imageUrl, isActive, externalUrl } = req.body;
        
        // Find the partner first
        const partner = await models.Partner.findByPk(partnerId);
        
        if (!partner) {
            return res.status(404).json({
                message: 'Partner not found'
            });
        }
        
        // Update the partner
        await partner.update({
            name,
            imageUrl,
            isActive,
            externalUrl
        });
        
        return res.status(200).json({
            message: "Partner updated successfully",
            data: partner
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.deletePartner = async (req, res) => {
    try {
        const partnerId = req.params.id;
        
        // Find the partner first
        const partner = await models.Partner.findByPk(partnerId);
        
        if (!partner) {
            return res.status(404).json({
                message: 'Partner not found'
            });
        }
        
        // Delete the partner
        await partner.destroy();
        
        return res.status(200).json({
            message: "Partner deleted successfully"
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.getUsers = async (req, res) => {
    try {
      const { role } = req.query; // Get the role from query params (either 'buyer' or 'seller')
  
      // If a role is provided, filter by it, otherwise fetch all users
      const whereCondition = role ? { role } : {};
  
      // Fetch users based on the role filter (if provided)
      const users = await models.User.findAll({
        where: whereCondition, // Apply the filter
      });
  
      return res.status(200).json({ message: `${role ? role : 'All'} users fetched successfully`, data: users });
    } catch (error) {
      console.error("Error fetching users:", error);
      return res.status(500).json({ error: "Error while fetching users" });
    }
};
  
exports.createUser = async (req, res) => {
    try {
      const { name, email, password, role } = req.body; // Adjust fields based on your DB schema
  
      if (!name || !email || !password) {
        return res.status(400).json({ error: "Missing required fields" });
      }
  
      const newUser = await models.User.create({
        name,
        email,
        password, // You should hash the password before saving
        role: role || 'seller', // Assign a default role if not provided
      });
  
      return res.status(201).json({ message: "User created successfully", data: newUser });
    } catch (error) {
      console.error("Error creating user:", error);
      return res.status(500).json({ error: "Error while creating user" });
    }
};

exports.updateUser = async (req, res) => {
    try {
      const id  = req.params.id; // Get user ID from request params
      console.log("Received Update Request for User ID:", id); // for debugging
      const { name, email, password, role } = req.body; // Get updated data
  
      const user = await models.User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
  
      // Update user details
      await user.update({
        name: name || user.name,
        email: email || user.email,
        password: password || user.password, // You should hash the password before saving
        role: role || user.role,
      });
  
      return res.status(200).json({ message: "User updated successfully", data: user });
    } catch (error) {
      console.error("Error updating user:", error);
      return res.status(500).json({ error: "Error while updating user" });
    }
  };
  
 // Delete user by ID
  exports.deleteUser = async (req, res) => {
    try {
      const id  = req.params.id; // Get user ID from request params
  
      const user = await models.User.findByPk(id);
        if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
  
      await user.destroy(); // Delete user
  
      return res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      return res.status(500).json({ error: "Error while deleting user" });
    }
  };

  exports.getOrders = async (req, res) => {
    try {
      const { fromDate, toDate } = req.query;
      
      // Debug the JWT payload to see what's actually there
      console.log("JWT Payload:", res.locals.jwtPayload);
      
      // Try different ways to get the user ID and role
      const jwtPayload = res.locals.jwtPayload || {};
      const userRole = jwtPayload.role || req.query.role || 'unknown';
      
      // Look for user ID in various possible places
      let userId;
      if (jwtPayload.id) {
        userId = jwtPayload.id;
      } else if (jwtPayload.userId) {
        userId = jwtPayload.userId;
      } else if (jwtPayload.sub) {
        userId = jwtPayload.sub;
      } else if (req.query.userId) {
        userId = req.query.userId;
      }
      
      console.log("Extracted user role:", userRole);
      console.log("Extracted user ID:", userId);
      
      // If we still don't have a user ID but have a seller role, something is wrong
      if (!userId && userRole === 'seller') {
        console.log("Warning: Seller role detected but no user ID found in token");
        return res.status(400).json({ 
          message: "User identification error. Please log out and log in again.",
          error: "Missing user identification in token"
        });
      }
  
      // Handle date range filter condition
      const dateCondition = {};
      if (fromDate || toDate) {
        if (fromDate) {
          dateCondition[Op.gte] = new Date(fromDate);
        }
        if (toDate) {
          dateCondition[Op.lte] = new Date(toDate);
        }
      }
  
      let orders = [];
  
      if (userRole === "seller") {
        // Get all orders, we'll filter them later
        orders = await models.Order.findAll({
          include: [
            {
              model: models.OrderItem,
              include: [
                {
                  model: models.Product,
                  // Instead of filtering here, we'll return all products
                  // and filter them after we get the data
                }
              ]
            }
          ],
          where: Object.keys(dateCondition).length !== 0 ? { createdAt: dateCondition } : {}
        });
  
        console.log(`Retrieved ${orders.length} total orders before filtering for seller`);
        
        // Using a set for seller-specific order IDs
        const sellerOrderIds = new Set();
        
        // Identify which orders contain this seller's products
        for (const order of orders) {
          for (const item of order.OrderItems || []) {
            const product = item.Product;
            if (!product) continue;
            
            // Log product details to help identify the seller ID field
            console.log("Product:", {
              id: product.id,
              name: product.name,
              possibleSellerFields: {
                sellerId: product.sellerId,
                userId: product.userId,
                createdBy: product.createdBy,
                createdById: product.createdById,
                ownerId: product.ownerId
              }
            });
            
            // Check any possible field that might identify the seller
            if (product.sellerId === userId || 
                product.userId === userId || 
                product.createdBy === userId ||
                product.createdById === userId ||
                product.ownerId === userId) {
              sellerOrderIds.add(order.id);
              break; // Found a product by this seller, no need to check other items
            }
          }
        }
        
        console.log(`Found ${sellerOrderIds.size} orders containing seller's products`);
        
        // Filter orders to only include those with seller's products
        orders = orders.filter(order => sellerOrderIds.has(order.id));
        
      } else if (userRole === "buyer") {
        // For buyers, get their orders
        orders = await models.Order.findAll({
          where: {
            userId: userId,
            ...(Object.keys(dateCondition).length !== 0 && { createdAt: dateCondition })
          },
          include: [
            {
              model: models.OrderItem,
              include: [
                {
                  model: models.Product
                }
              ]
            }
          ]
        });
      } else {
        // Admin sees all orders
        orders = await models.Order.findAll({
          where: Object.keys(dateCondition).length !== 0 ? { createdAt: dateCondition } : {},
          include: [
            {
              model: models.OrderItem,
              include: [
                {
                  model: models.Product
                }
              ]
            }
          ]
        });
      }
  
      if (!orders || orders.length === 0) {
        return res.status(200).json({ message: "No orders available" });
      }
  
      return res.status(200).json({ 
        message: "Order history fetched successfully", 
        data: orders 
      });
    } catch (error) {
      console.error("Error fetching order history:", error);
      return res.status(500).json({ error: "Error while fetching order history" });
    }
  };
  exports.getOrderItems = async (req, res) => {
    try {
      const orderId = req.params.id;
      
      // Basic query to find order first
      const order = await models.Order.findByPk(orderId);
      
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      // Always include product data with necessary details
      const orderItems = await models.OrderItem.findAll({
        where: { orderId },
        include: [
          {
            model: models.Product,
            include: [
              { model: models.ProductImage },
              { model: models.Manufacturer, as: 'manufacturer' },
              { model: models.Category, as: 'MainCategory' },
              { model: models.Category, as: 'SubCategory' }
            ]
          }
        ]
      });
      
      return res.status(200).json({ 
        message: "Order items fetched successfully", 
        data: orderItems 
      });
    } catch (error) {
      console.error("Error fetching order items:", error);
      return res.status(500).json({ error: "Error while fetching order items" });
    }
  };

  exports.getManufacturer = async(req,res) => {
    try{
        role=res.locals.jwtPayload.role;
        let whereCondition={};
        if(role=="seller"){
            whereCondition["createdBy"]=role;
        }
    const manufacturer = await models.Manufacturer.findAll({createdBy:whereCondition});
    return res.status(200).json({ message: "manufacturer fetched successfully", data: manufacturer });
    } catch(error) {
        console.error("error fetchig the manufacturer",error);
        return res.status(500).json({ error: "error"});
    }
  };
 
  exports.addManufacturer = async (req, res) => {
    try {


        const { name, image, description } = req.body;
       role=res.locals.jwtPayload.role;
       if(role){
        req.body.createdBy=role;
       }
        // Create manufacturer in the database
        const newManufacturer = await models.Manufacturer.create(req.body);

        return res.status(201).json({ message: "Manufacturer added successfully", data: newManufacturer });

    } catch (error) {
        console.error("Error adding manufacturer:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

exports.updateManufacturer = async (req, res) => {
    try {
        const manufacturerId = req.params.id;
        const { name, image, description } = req.body;

        console.log("Received update request for manufacturer:", manufacturerId);
        console.log("Request body:", req.body);

        // Validate required fields
        if (!name || !image || !description) {
            console.log("Missing required fields: name, image, or description", req.body);
            return res.status(400).json({ error: "All fields are required" });
        }

        // Find manufacturer by ID
        const manufacturer = await models.Manufacturer.findByPk(manufacturerId);
        if (!manufacturer) {
            console.log(`Manufacturer with ID ${manufacturerId} not found`);
            return res.status(404).json({ error: "Manufacturer not found" });
        }

        console.log("Existing manufacturer data:", manufacturer.dataValues);

        // Update manufacturer details
        await manufacturer.update({ name, image, description });
        await manufacturer.reload(); // Reload from database

        console.log("Updated manufacturer data:", manufacturer.dataValues);

        return res.status(200).json({
            message: "Manufacturer updated successfully",
            data: manufacturer
        });

    } catch (error) {
        console.error("Error updating manufacturer:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

// DELETE: Remove a manufacturer by ID
exports.deleteManufacturer = async (req, res) => {
    try {
        const { id } = req.params;

        const manufacturer = await models.Manufacturer.findByPk(id);

        if (!manufacturer) {
            return res.status(404).json({ error: "Manufacturer not found" });
        }

        await manufacturer.destroy();

        return res.status(200).json({ message: "Manufacturer deleted successfully" });

    } catch (error) {
        console.error("Error deleting manufacturer:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};



exports.getTechnicalResources = async (req, res) => {
    try {
      // Fetch all technical resources
      const technicalResources = await models.TechnicalResource.findAll({
        attributes: ["id", "title", "type", "content", "imageUrl", "videoUrl", "downloadUrl", "resourceCategoryId", "keywords", "isActive"], 
        order: [["createdAt", "DESC"]] // Order by newest first
        // Removed the limit: 6 to get all resources
      });

      // Format response
      const formattedResources = technicalResources.map(resource => ({
        id: resource.id,
        title: resource.title, 
        type: resource.type,
        content: resource.content,
        imageUrl: resource.imageUrl,
        videoUrl: resource.videoUrl,
        downloadUrl: resource.downloadUrl,
        resourceCategoryId: resource.resourceCategoryId,
        keywords: resource.keywords,
        isActive: resource.isActive
      }));

      res.status(200).json({ 
        status: true, 
        message: "Technical resources fetched successfully", 
        data: formattedResources 
      });

      // Check if there are resources
      const count = await models.TechnicalResource.count();
      console.log("Total technical resources:", count);

    } catch (error) {
      console.error("Error fetching technical resources:", error);
      res.status(500).json({ 
                status: false, 
        message: "Failed to fetch technical resources",
        error: error.message
      });
    }
};

exports.addTechnicalResource = async (req, res) => {
    try {
        const { title, type, content, imageUrl, videoUrl, downloadUrl, resourceCategoryId, keywords, isActive } = req.body;

        // Validate required fields
        if (!title || !type || !content) {
            return res.status(400).json({ status: false, message: "Required fields (title, type, content) are missing." });
        }

        // Create a new technical resource
        const newResource = await models.TechnicalResource.create({
            title,
            type,
            content,
            imageUrl,
            videoUrl,
            downloadUrl,
            resourceCategoryId,
            keywords,
            isActive: isActive !== undefined ? isActive : true
        });

        return res.status(201).json({ status: true, message: "Technical resource added successfully.", data: newResource });

    } catch (error) {
        console.error("Error adding technical resource:", error);
        return res.status(500).json({ 
            status: false, 
            message: "Failed to add technical resource",
            error: error.message
        });
    }
};

// Update technical resource by ID
exports.updateTechnicalResource = async (req, res) => {
    try {
        const resourceId = req.params.id;
        const { title, type, content, imageUrl, videoUrl, downloadUrl, resourceCategoryId, keywords, isActive } = req.body;

        // Find the resource first
        const resource = await models.TechnicalResource.findByPk(resourceId);
        
        if (!resource) {
            return res.status(404).json({
                status: false,
                message: 'Technical resource not found'
            });
        }
        
        // Helper function to handle special NULL_VALUE
        const processField = (value, defaultValue) => {
            if (value === 'NULL_VALUE') return null;
            return value !== undefined ? value : defaultValue;
        };
        
        // Update the resource with new values
        await resource.update({
            title: title || resource.title,
            type: type || resource.type,
            content: content || resource.content,
            imageUrl: processField(imageUrl, resource.imageUrl),
            videoUrl: processField(videoUrl, resource.videoUrl),
            downloadUrl: processField(downloadUrl, resource.downloadUrl),
            resourceCategoryId: processField(resourceCategoryId, resource.resourceCategoryId),
            keywords: processField(keywords, resource.keywords),
            isActive: isActive !== undefined ? isActive : resource.isActive
        });
        
        return res.status(200).json({
            status: true, 
            message: "Technical resource updated successfully",
            data: resource
        });
    } catch (error) {
        console.error("Error updating technical resource:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to update technical resource",
            error: error.message
        });
    }
};

// Delete technical resource by ID
exports.deleteTechnicalResource = async (req, res) => {
    try {
        const resourceId = req.params.id;
        
        // Find the resource first
        const resource = await models.TechnicalResource.findByPk(resourceId);
        
        if (!resource) {
            return res.status(404).json({
                status: false,
                message: 'Technical resource not found'
            });
        }
        
        // Delete the resource
        await resource.destroy();
        
        return res.status(200).json({
            status: true,
            message: "Technical resource deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting technical resource:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to delete technical resource",
            error: error.message
        });
    }
};



exports.getResourceTypeDropdown = async (req, res) => {
    try {
        // These are the allowed types defined in the TechnicalResource model's ENUM
        const resourceTypes = ["blog", "guide", "video", "datasheet"];
        
        return res.status(200).json({
            status: true,
            message: "Resource types fetched successfully",
            data: resourceTypes
        });
    } catch (error) {
        console.error("Error fetching resource types:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch resource types",
            error: error.message
        });
    }
};

// Get resource category dropdown values for technical resources
exports.getResourceCategoryDropdown = async (req, res) => {
    try {
        // Fetch all resource categories
        const categories = await models.ResourceCategory.findAll({
            attributes: ['id', 'name'],
            order: [['name', 'ASC']]
        });
        
        return res.status(200).json({
            status: true,
            message: "Resource categories fetched successfully",
            data: categories
        });
    } catch (error) {
        console.error("Error fetching resource categories:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch resource categories",
            error: error.message
        });
    }
};

exports.getTechnicalResourceById = async (req, res) => {
    try {
        const resourceId = req.params.id;
        
        // Find the resource
        const resource = await models.TechnicalResource.findByPk(resourceId, {
            attributes: ["id", "title", "type", "content", "imageUrl", "videoUrl", "downloadUrl", "resourceCategoryId", "keywords", "isActive", "createdAt", "updatedAt"]
        });
        
        if (!resource) {
            return res.status(404).json({
                status: false,
                message: 'Technical resource not found'
            });
        }
        
        return res.status(200).json({
            status: true,
            message: "Technical resource fetched successfully",
            data: resource
        });
    } catch (error) {
        console.error("Error fetching technical resource:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch technical resource",
            error: error.message
        });
    }
};

// Banner Admin Controller
exports.getAllBanners = async (req, res) => {
    try {
        const banners = await models.Banner.findAll({
            order: [['order', 'ASC']] // Sort by order field in ascending order
        });
        
        return res.status(200).json({
            message: "Banners fetched successfully",
            data: banners
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.addBanner = async (req, res) => {
    try {
        const { imageUrl, title, description, isActive, order, isBaseImage } = req.body;
        
        // Create the new banner
        const newBanner = await models.Banner.create({
            imageUrl,
            title,
            description,
            isActive: isActive !== undefined ? isActive : true,
            order: order || 0,
            isBaseImage: isBaseImage || false
        });
        
        return res.status(201).json({
            message: "Banner created successfully",
            data: newBanner
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.updateBanner = async (req, res) => {
    try {
        const bannerId = req.params.id;
        const { imageUrl, title, description, isActive, order, isBaseImage } = req.body;
        
        // Find the banner first
        const banner = await models.Banner.findByPk(bannerId);
        
        if (!banner) {
            return res.status(404).json({
                message: 'Banner not found'
            });
        }
        
        // Update the banner
        await banner.update({
            imageUrl,
            title,
            description,
            isActive,
            order,
            isBaseImage
        });
        
        return res.status(200).json({
            message: "Banner updated successfully",
            data: banner
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.deleteBanner = async (req, res) => {
    try {
        const bannerId = req.params.id;
        
        // Find the banner first
        const banner = await models.Banner.findByPk(bannerId);
        
        if (!banner) {
            return res.status(404).json({
                message: 'Banner not found'
            });
        }
        
        // Delete the banner
        await banner.destroy();
        
        return res.status(200).json({
            message: "Banner deleted successfully"
        });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};

exports.getRoleDropdown = async (req, res) => {
    try {
        const roles = ['Admin', 'Seller', 'Buyer']; // Define available roles
        return res.status(200).json({ roles });
    } catch (error) {
        console.error("Error fetching roles:", error);
        return res.status(500).json({ error: "Error fetching roles" });
    }
};

exports.adminRegistration = async (req, res) => {
    try {
        const { name, email, password, confirmPassword, role } = req.body.data;
        console.log("Request Body:", req.body);

        // ✅ Default role to "buyer"
        const userRole = role || "buyer";

        // ✅ Validate required fields
        if (!name || name.trim() === "") {
            return res.status(400).json({ status: false, message: "Name is required" });
        }
        if (!email || email.trim() === "") {
            return res.status(400).json({ status: false, message: "Email is required" });
        }
        if (!password || password.trim() === "") {
            return res.status(400).json({ status: false, message: "Password is required" });
        }
        if (!confirmPassword || confirmPassword.trim() === "") {
            return res.status(400).json({ status: false, message: "Confirm Password is required" });
        }
        if (password !== confirmPassword) {
            return res.status(400).json({ status: false, message: "Passwords do not match" });
        }
        if (!["buyer", "seller", "admin"].includes(userRole)) {
            return res.status(400).json({ status: false, message: "Invalid role selected" });
        }

        // ✅ Check if the user already exists
        const existingUser = await models.User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ status: false, message: "User already exists" });
        }

        // ✅ Validate password complexity
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                status: false,
                message: "Password must be at least 8 characters, contain one number, and one special character",
            });
        }

        // ✅ Hash the password
        const salt = await bcrypt.genSalt(10);
        const passHash = await bcrypt.hash(password, salt);

        // ✅ Create a new user with default role "buyer"
        const user = await models.User.create({
            name,
            email,
            password: passHash,
            role: userRole, // Default "buyer" if not provided
        });

        return res.json({
            status: true,
            message: "Buyer registered successfully",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                created_at: user.createdAt, // Ensure this field exists
            },
        });

    } catch (error) {
        console.error("Error in Registration:", error);
        return res.status(500).json({
            status: false,
            message: "An error occurred during registration",
            error: error.message,
        });
    }
};


exports.adminLogin = async (req, res) => {
    try {
        console.log("Login Request Body:", req.body);  // Debug input

        const { email, password } = req.body?.data || {}; 

        if (!email || !password) {
            return res.status(400).json({ status: false, message: "Email and Password are required" });
        }

        const user = await models.User.findOne({ where: { email: email.toString() } });
        
        if (!user) {
            return res.status(401).json({ status: false, message: "User not found!" });
        }

        // ✅ Fix Password Verification
        if (!bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({ status: false, message: "Incorrect email or password" });
        }

        if (!user.isActive) {
            return res.status(403).json({
                status: false, 
                message: user.OtpVerification ? "Account deactivated!" : "Mobile verification is pending!",
            });
        }

        // ✅ Fix JWT Token
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_KEY,
            { expiresIn: "365d" }
        );

        return res.json({
            status: true, 
            message: "Login Successful",
            token: token,
            data: { userId: user.id, email: user.email, role: user.role },
        });

    } catch (error) {
        console.error("Error in adminLogin:", error);
        res.status(500).json({
            status: false,
            message: "An error occurred during login",
            error: error.message,
        });
    }
};

// GET /v1/admin/buyers
exports.getBuyers = async (req, res) => {
    try {
        // Find all users with role="buyer"
        const buyers = await models.User.findAll({
            where: { role: 'buyer' },
            attributes: [
                'id', 'name', 'email', 'isActive', 'createdAt', 'updatedAt',
                [
                    sequelize.literal(`(
                        SELECT COUNT(*)
                        FROM "Wishlists"
                        WHERE "Wishlists"."userId" = "User"."id"
                    )`),
                    'wishlistCount'
                ]
            ],
            order: [['createdAt', 'DESC']]
        });
        
        return res.status(200).json({
            message: "Buyers fetched successfully",
            count: buyers.length,
            data: buyers
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            status: false,
            message: "Failed to fetch buyers",
            error: err.message
        });
    }
};

exports.updateBuyerStatus = async (req, res) => {
    try {
        const buyerId = req.params.id;
        const { isActive } = req.body;
        
        // Update the user's status
        const buyer = await models.User.findByPk(buyerId);
        
        if (!buyer) {
            return res.status(404).json({
                status: false,
                message: "Buyer not found"
            });
        }
        
        // Update the status
        await buyer.update({ isActive });
        
        return res.status(200).json({
            status: true,
            message: `Buyer ${isActive ? 'activated' : 'deactivated'} successfully`,
            data: {
                id: buyer.id,
                name: buyer.name,
                email: buyer.email,
                isActive: buyer.isActive,
                updatedAt: buyer.updatedAt
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            status: false,
            message: "Failed to update buyer status",
            error: err.message
        });
    }
};

exports.deleteBuyer = async (req, res) => {
    try {
        const buyerId = req.params.id;
        console.log("Attempting to delete buyer with ID:", buyerId);
        
        // Find the buyer with associated data
        const buyer = await models.User.findByPk(buyerId, {
            include: [
                { model: models.Order },
                { model: models.CartItem },
                { model: models.Review },
                { model: models.Wishlist },
                { model: models.RazorpayHistory },
                { model: models.Address, as: 'addresses' },
                { model: models.AppliedCoupon, as: 'appliedcoupon' }
            ]
        });
        
        if (!buyer) {
            return res.status(404).json({
                status: false,
                message: "Buyer not found"
            });
        }
        
        if (buyer.role !== 'buyer') {
            return res.status(400).json({
                status: false,
                message: "User is not a buyer"
            });
        }
        
        // Check if buyer has existing orders
        if (buyer.Orders && buyer.Orders.length > 0) {
            console.log("Buyer has existing orders, deactivating instead of deleting");
            await buyer.update({ isActive: false });
            
            return res.status(200).json({
                status: true,
                message: "Buyer has existing orders and cannot be deleted. The account has been deactivated instead.",
                wasDeactivated: true
            });
        }
        
        // Delete associated data manually to ensure proper cascade
        const transaction = await sequelize.transaction();
        
        try {
            // Delete all associated data
            if (buyer.CartItems && buyer.CartItems.length > 0) {
                await models.CartItem.destroy({ where: { userId: buyerId }, transaction });
            }
            
            if (buyer.Reviews && buyer.Reviews.length > 0) {
                await models.Review.destroy({ where: { userId: buyerId }, transaction });
            }
            
            if (buyer.Wishlists && buyer.Wishlists.length > 0) {
                await models.Wishlist.destroy({ where: { userId: buyerId }, transaction });
            }
            
            if (buyer.RazorpayHistories && buyer.RazorpayHistories.length > 0) {
                await models.RazorpayHistory.destroy({ where: { userId: buyerId }, transaction });
            }
            
            if (buyer.addresses && buyer.addresses.length > 0) {
                await models.Address.destroy({ where: { userId: buyerId }, transaction });
            }
            
            if (buyer.appliedcoupon && buyer.appliedcoupon.length > 0) {
                await models.AppliedCoupon.destroy({ where: { userId: buyerId }, transaction });
            }
            
            // Finally delete the buyer
            await buyer.destroy({ transaction });
            
            // Commit transaction
            await transaction.commit();
            
            return res.status(200).json({
                status: true,
                message: "Buyer and all associated data deleted successfully"
            });
        } catch (destroyError) {
            // Rollback transaction on error
            await transaction.rollback();
            console.error("Error during transaction:", destroyError);
            
            // If deletion fails, deactivate the user instead
            await buyer.update({ isActive: false });
            
            return res.status(200).json({
                status: true,
                message: "Buyer could not be deleted due to database constraints. The account has been deactivated instead.",
                wasDeactivated: true
            });
        }
    } catch (err) {
        console.error("Failed to delete buyer:", err);
        res.status(500).json({
            status: false,
            message: "Failed to delete buyer",
            error: err.message,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
};

// Get all payment gateways
exports.getAllPaymentGateway = async (req, res) => {
    try {
        const gateways = await models.RazorpayMaster.findAll();
        
        return res.status(200).json({
            message: "Payment Gateways fetched successfully",
            data: gateways
        });
    } catch (err) {
        console.error(err);
        res.send(Common.formatError(err.error));
    }
};

// Add a new payment gateway
exports.addPaymentGateway = async (req, res) => {
    try {
        const { mode, key, secret, is_active } = req.body;

        // Validate required fields
        if (!mode || !key || !secret) {
            return res.status(400).json({
                message: "Missing required fields: mode, key, secret"
            });
        }

        const newGateway = await models.RazorpayMaster.create({
            mode,
            key,
            secret,
            is_active: is_active !== undefined ? is_active : false
        });

        return res.status(201).json({
            message: "Payment Gateway created successfully",
            data: newGateway
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message || "Internal Server Error" });
    }
};

// Update a payment gateway
exports.updatePaymentGateway = async (req, res) => {
    try {
        let gatewayId = req.params.id;

        // Validate UUID Format
        if (!/^[0-9a-fA-F-]{36}$/.test(gatewayId)) {
            return res.status(400).json({
                message: "Invalid Payment Gateway ID format"
            });
        }

        const { mode, key, secret, is_active } = req.body;

        // 🔹 Ensure you're querying the correct model: RazorpayMaster
        const gateway = await models.RazorpayMaster.findByPk(gatewayId);

        if (!gateway) {
            return res.status(404).json({
                message: "Payment Gateway not found"
            });
        }

        // 🔹 Update the gateway details
        await gateway.update({
            mode,
            key,
            secret,
            is_active
        });

        return res.status(200).json({
            message: "Payment Gateway updated successfully",
            data: gateway
        });
    } catch (err) {
        console.error("Error updating payment gateway:", err);
        res.status(500).json({ error: err.message || "Internal Server Error" });
    }
};

// Delete a payment gateway
exports.deletePaymentGateway = async (req, res) => {
    try {
        const gatewayId = req.params.id;

        const gateway = await models.RazorpayMaster.findByPk(gatewayId);

        if (!gateway) {
            return res.status(404).json({
                message: "Payment Gateway not found"
            });
        }

        await gateway.destroy();

        return res.status(200).json({
            message: "Payment Gateway deleted successfully"
        });
    } catch (err) {
        console.error(err);
        res.send(Common.formatError(err.error));
    }
};

// Resource Category Admin Controller
exports.getAllResourceCategories = async (req, res) => {
    try {
        const categories = await models.ResourceCategory.findAll({
            order: [['name', 'ASC']] // Sort by name in ascending order
        });
        
        return res.status(200).json({
            status: true,
            message: "Resource categories fetched successfully",
            data: categories
        });
    } catch (error) {
        console.error("Error fetching resource categories:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch resource categories",
            error: error.message
        });
    }
};

exports.getResourceCategoryById = async (req, res) => {
    try {
        const categoryId = req.params.id;
        
        // Find the category
        const category = await models.ResourceCategory.findByPk(categoryId, {
            include: [{
                model: models.TechnicalResource,
                as: 'resourceCategory'
            }]
        });
        
        if (!category) {
            return res.status(404).json({
                status: false,
                message: 'Resource category not found'
            });
        }
        
        return res.status(200).json({
            status: true,
            message: "Resource category fetched successfully",
            data: category
        });
    } catch (error) {
        console.error("Error fetching resource category:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch resource category",
            error: error.message
        });
    }
};

exports.addResourceCategory = async (req, res) => {
    try {
        const { name } = req.body;

        // Validate required fields
        if (!name) {
            return res.status(400).json({ 
                status: false, 
                message: "Category name is required." 
            });
        }

        // Check if category with same name already exists
        const existingCategory = await models.ResourceCategory.findOne({
            where: { name }
        });

        if (existingCategory) {
            return res.status(400).json({ 
                status: false, 
                message: "A category with this name already exists." 
            });
        }

        // Create a new resource category
        const newCategory = await models.ResourceCategory.create({
            name
        });

        return res.status(201).json({ 
            status: true, 
            message: "Resource category added successfully.", 
            data: newCategory 
        });

    } catch (error) {
        console.error("Error adding resource category:", error);
        return res.status(500).json({ 
            status: false, 
            message: "Failed to add resource category",
            error: error.message
        });
    }
};

exports.updateResourceCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        const { name } = req.body;

        // Validate required fields
        if (!name) {
            return res.status(400).json({ 
                status: false, 
                message: "Category name is required." 
            });
        }

        // Find the category first
        const category = await models.ResourceCategory.findByPk(categoryId);
        
        if (!category) {
            return res.status(404).json({
                status: false,
                message: 'Resource category not found'
            });
        }

        // Check if another category with the new name already exists
        if (name !== category.name) {
            const existingCategory = await models.ResourceCategory.findOne({
                where: { name }
            });

            if (existingCategory) {
                return res.status(400).json({ 
                    status: false, 
                    message: "A category with this name already exists." 
                });
            }
        }
        
        // Update the category
        await category.update({
            name
        });
        
        return res.status(200).json({
            status: true,
            message: "Resource category updated successfully",
            data: category
        });
    } catch (error) {
        console.error("Error updating resource category:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to update resource category",
            error: error.message
        });
    }
};

exports.deleteResourceCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        
        // Find the category first
        const category = await models.ResourceCategory.findByPk(categoryId, {
            include: [{
                model: models.TechnicalResource,
                as: 'resourceCategory'
            }]
        });
        
        if (!category) {
            return res.status(404).json({
                status: false,
                message: 'Resource category not found'
            });
        }
        
        // Check if category has associated technical resources
        if (category.resourceCategory && category.resourceCategory.length > 0) {
            return res.status(400).json({
                status: false,
                message: "Cannot delete category with associated technical resources. Please reassign or delete the resources first."
            });
        }
        
        // Delete the category
        await category.destroy();
        
        return res.status(200).json({
            status: true,
            message: "Resource category deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting resource category:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to delete resource category",
            error: error.message
        });
    }
};

// exports.resetPassword = async (req, res) => {
//     try {
//         const adminId = req.user.id; // Assuming you get admin ID from authentication middleware
//         const { newPassword, confirmPassword } = req.body;

//         if (!newPassword || !confirmPassword) {
//             return res.status(400).json({ message: "Both new password and confirm password are required" });
//         }

//         // Hash new password
//         const hashedPassword = bcrypt.hashSync(newPassword, 10);

//         // Update password in database
//         await Admin.update({ password: hashedPassword }, { where: { id: adminId } });

//         return res.status(200).json({ message: "Password reset successfully" });

//     } catch (error) {
//         console.error("Error resetting password:", error);
//         return res.status(500).json({ message: "Something went wrong" });
//     }
// };

exports.resetPassword = async (req, res) => {
    try {
        console.log("Decoded User:", req.user); // Debugging

        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: "Unauthorized: Invalid user" });
        }

        const adminId = req.user.id;
        const { newPassword, confirmPassword } = req.body;

        if (!newPassword || !confirmPassword) {
            return res.status(400).json({ message: "Both new password and confirm password are required" });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({ message: "Passwords do not match" });
        }

        // Hash new password
        const hashedPassword = bcrypt.hashSync(newPassword, 10);

        // Update password in database
        await Admin.update({ password: hashedPassword }, { where: { id: adminId } });

        return res.status(200).json({ message: "Password reset successfully" });

    } catch (error) {
        console.error("Error resetting password:", error);
        return res.status(500).json({ message: "Something went wrong" });
    }
};
// Update order status
exports.updateOrderStatus = async (req, res) => {
    try {
        const orderId = req.params.id;
        const { status, trackingNumber } = req.body;
        
        // Create update object to hold fields to update
        const updateData = {};
        
        // Handle status update if provided
        if (status) {
            // Validate status value
            const validStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    status: false,
                    message: `Status must be one of: ${validStatuses.join(', ')}`
                });
            }
            updateData.status = status;
        }
        
        // Handle tracking number update if provided
        if (trackingNumber !== undefined) {
            updateData.trackingNumber = trackingNumber;
        }
        
        // Ensure at least one field is being updated
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                status: false,
                message: "At least one of status or trackingNumber must be provided"
            });
        }
        
        // Find the order first
        const order = await models.Order.findByPk(orderId);
        
        if (!order) {
            return res.status(404).json({
                status: false,
                message: 'Order not found'
            });
        }
        
        // Update the order with the provided fields
        await order.update(updateData);
        
        return res.status(200).json({
            status: true,
            message: "Order updated successfully",
            data: {
                id: order.id,
                userId: order.userId,
                status: order.status,
                trackingNumber: order.trackingNumber,
                updatedAt: order.updatedAt
            }
        });
    } catch (error) {
        console.error("Error updating order:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to update order",
            error: error.message
        });
    }
};

exports.getAllPaymentHistory = async (req, res) => {
    try {


        const role =res.locals.jwtPayload.role;
          whereCondition={}
        if(role=="seller"){
        whereCondition["createdBy"]=role;
        }
        const history = await models.Order.findAll({where:whereCondition});
        
        return res.status(200).json({
            message: "Payment History fetched successfully",
            data: history
        });
    } catch (err) {
        console.error(err);
        res.send(Common.formatError(err.error));
    }
};

exports.getTopRatedProducts = async (req, res) => {
    try {
        const role = res.locals.jwtPayload.role;
       whereCondition={isActive:true}
       if(role=="sellere"){
        whereCondition["createdBy"]=role;
       }
      const topRatedProducts = await models.Product.findAll({
        where: whereCondition, 
        attributes: ["id", "name", "basePrice", "mrp", "overallRating"],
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
          }
        ],
        order: [["overallRating", "DESC"]], // 🔥 Sort by overallRating (highest first)
        limit: 6
      });
  
      const formattedProducts = topRatedProducts.map(product => {
        return {
          id: product.id,
          title: product.name,
          category: product.SubCategory?.name || "Unknown",
          categoryId: product.SubCategory?.id || null,
          image: product.ProductImages?.[0]?.url || null,
          mrp: product.mrp,
          actualPrice: product.basePrice,
          averageRating: product.overallRating // Add this to response
        };
      });
  
      console.log("Top Rated Products:", formattedProducts);
      res.send({ status: true, data: formattedProducts });
    } catch (error) {
      console.error("Error fetching top-rated products:", error);
      res.status(500).json({ status: false, message: "Failed to fetch top-rated products" });
    }
  };
  
//   exports.getPopularProducts = async (req, res) => {
//     try {
//       const limit = parseInt(req.query.limit) || 5;
      
//       const popularProducts = await models.Product.findAll({
//         where: { 
//           isActive: true,
//           isPopular: true 
//         },
//         attributes: ["id", "name", "basePrice", "mrp", "salesCount"],
//         include: [
//           {
//             model: models.Category,
//             as: "SubCategory",
//             attributes: ["id", "name"]
//           },
//           {
//             model: models.ProductImage,
//             attributes: ["url"],
//             limit: 1
//           }
//         ],
//         order: [["salesCount", "DESC"]], // Sort by sales count (highest first)
//         limit: limit
//       });
  
//       const formattedProducts = popularProducts.map(product => {
//         return {
//           id: product.id,
//           title: product.name,
//           category: product.SubCategory?.name || "Unknown",
//           categoryId: product.SubCategory?.id || null,
//           image: product.ProductImages?.[0]?.url || null,
//           mrp: product.mrp,
//           actualPrice: product.basePrice,
//           salesCount: product.salesCount || 0
//         };
//       });
  
//       console.log("Popular Products:", formattedProducts);
//       res.send({ status: true, data: formattedProducts });
//     } catch (error) {
//       console.error("Error fetching popular products:", error);
//       res.status(500).json({ status: false, message: "Failed to fetch popular products" });
//     }
//   };

  exports.getPopularProducts = async (req, res) => {
    try {

        const role = res.locals.jwtPayload.role;
       whereCondition={isActive:true,isPopular: true}
       if(role=="sellere"){
        whereCondition["createdBy"]=role;
       }
      const limit = parseInt(req.query.limit) || 5;
      
      const popularProducts = await models.Product.findAll({
        where: whereCondition,
        attributes: ["id", "name", "basePrice", "mrp"],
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
          }
        ],
        // Remove the order by salesCount since that column doesn't exist
        limit: limit
      });
  
      const formattedProducts = popularProducts.map(product => {
        return {
          id: product.id,
          title: product.name,
          category: product.SubCategory?.name || "Unknown",
          categoryId: product.SubCategory?.id || null,
          image: product.ProductImages?.[0]?.url || null,
          mrp: product.mrp,
          actualPrice: product.basePrice,
          // Set a default value for salesCount since it doesn't exist in the database
          salesCount: 0
        };
      });
  
      console.log("Popular Products:", formattedProducts);
      res.send({ status: true, data: formattedProducts });
    } catch (error) {
      console.error("Error fetching popular products:", error);
      res.status(500).json({ status: false, message: "Failed to fetch popular products" });
    }
  };
    
exports.updateAdminProfile = async (req, res) => {
    try {
        const { name, mobile, email, userId } = req.body;
        
        // Try to get userId from JWT token first, then fallback to request parameters
        let userIdentifier;
        
        if (res.locals && res.locals.jwtPayload && res.locals.jwtPayload.userId) {
            // If JWT middleware is applied, use the token's userId
            userIdentifier = { id: res.locals.jwtPayload.userId };
        } else if (userId) {
            // If userId is provided in request body
            userIdentifier = { id: userId };
        } else if (email) {
            // If email is provided in request body
            userIdentifier = { email };
        } else {
            return res.status(400).json({
                status: false,
                message: "User ID or email is required"
            });
        }
        
        // Find the user
        const user = await models.User.findOne({
            where: { 
                ...userIdentifier,
                role: {[Op.in]: ['admin', 'seller']}
            }
        });
        
        if (!user) {
            return res.status(404).json({
                status: false,
                message: 'User not found'
            });
        }
        
        // Check if mobile number already exists for another user
        if (mobile && mobile !== user.mobile) {
            const mobileExists = await models.User.findOne({
                where: {
                    mobile,
                    id: { [Op.ne]: user.id }
                }
            });

            if (mobileExists) {
                return res.status(400).json({
                    status: false,
                    message: 'Mobile number is already in use by another account'
                });
            }
        }
        
        // Prepare update data
        const updateData = {};
        if (name) updateData.name = name;
        if (mobile) updateData.mobile = mobile;
        
        // Update user information
        await models.User.update(
            updateData,
            {
                where: { id: user.id }
            }
        );
        
        // Fetch the updated user
        const updatedUser = await models.User.findByPk(user.id, {
            attributes: ['id', 'name', 'email', 'mobile', 'role', 'isActive', 'createdAt', 'updatedAt']
        });
        
        return res.status(200).json({
            status: true,
            message: 'User profile updated successfully',
            data: updatedUser
        });
    } catch (error) {
        console.error('Error updating user profile:', error);
        return res.status(500).json({
            status: false,
            message: 'Failed to update user profile',
            error: error.message
        });
    }
};

exports.getAdminProfile = async (req, res) => {
    try {
        const { email, userId, role } = req.query;
        
        // Try to get userId from JWT token first, then fallback to request parameters
        let userIdentifier;
        
        if (res.locals && res.locals.jwtPayload && res.locals.jwtPayload.userId) {
            // If JWT middleware is applied, use the token's userId
            userIdentifier = { id: res.locals.jwtPayload.userId };
        } else if (userId) {
            // If userId is provided in query params
            userIdentifier = { id: userId };
        } else if (email) {
            // If email is provided in query params
            userIdentifier = { email };
        } else {
            return res.status(400).json({
                status: false,
                message: "User ID or email is required"
            });
        }
        
        // Set up where condition
        const whereCondition = {
            ...userIdentifier
        };
        
        // If specific role is requested, filter by that role
        // Otherwise, search for both admin and seller roles
        if (role && role !== 'all') {
            whereCondition.role = role;
        } else {
            whereCondition.role = { [Op.in]: ['admin', 'seller'] };
        }
        
        // Find user matching the criteria
        const user = await models.User.findOne({
            where: whereCondition,
            attributes: ['id', 'name', 'email', 'mobile', 'role', 'isActive', 'createdAt', 'updatedAt']
        });
        
        if (!user) {
            return res.status(404).json({
                status: false,
                message: 'User profile not found'
            });
        }
        
        return res.status(200).json({
            status: true,
            message: 'User profile fetched successfully',
            data: user
        });
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return res.status(500).json({
            status: false,
            message: 'Failed to fetch user profile',
            error: error.message
        });
    }
};

exports.getTopSellers = async (req, res) => {
    try {
      const role = res.locals.jwtPayload.role;
      const whereCondition = { isActive: true };
      
      if (role === "seller") {
        whereCondition["createdBy"] = role;
      }
      
      const topSellers = await models.Product.findAll({
        where: whereCondition, // Fixed: moved inside the options object
        attributes: [
          "sellerId",
          [sequelize.fn("COUNT", sequelize.col("Product.id")), "productCount"]
        ],
        include: [
          {
            model: models.User,
            attributes: ["id", "name", "email"]
          }
        ],
        group: ["Product.sellerId", "User.id"],
        order: [[sequelize.fn("COUNT", sequelize.col("Product.id")), "DESC"]],
        limit: 5
      });
  
      // Fixed: accessing User.name properly
      const formattedSellers = topSellers.map(item => ({
        sellerId: item.sellerId,
        name: item.User ? item.User.name : 'Unknown Seller',
        email: item.User ? item.User.email : '',
        productCount: parseInt(item.dataValues.productCount)
      }));
  
      res.send({ status: true, data: formattedSellers });
    } catch (error) {
      console.error("Error fetching top sellers:", error);
      res.status(500).json({ status: false, message: "Failed to fetch top sellers" });
    }
  };

exports.approveCategory=async(req,res)=>{
    try{
      const categoryId=req.params.id;

    const status=await models.Category.update({sellerStatus:true},{where:{id:categoryId}});
    if(status){
        res.send({status:true,message:"Category Approved successfully!"})
    }else{
        {
            res.send({status:false,message:"unable to Approve!"})
        }
    }
    }catch(error){

    }
}
exports.getAllAppliedCoupons = async (req, res) => {
    try {
      const appliedCoupons = await models.AppliedCoupon.findAll({
        include: [
          { model: models.User, attributes: ['id', 'email', 'name'] },
          { model: models.CouponCode, attributes: ['id', 'code', 'discountType', 'discountValue'] }
        ],
        order: [['appliedAt', 'DESC']]
      });
      
      return res.status(200).json({
        message: "Applied coupons fetched successfully",
        data: appliedCoupons
      });
    } catch (err) {
      console.log(err);
      res.send(Common.formatError(err.error));
    }
  };

// Coupon Code Admin Controller
exports.getAllCouponCodes = async (req, res) => {
    try {
        const couponCodes = await models.CouponCode.findAll({
            order: [['createdAt', 'DESC']]
        });
        
        return res.status(200).json({
            status: true,
            message: "Coupon codes fetched successfully",
            data: couponCodes
        });
    } catch (error) {
        console.error("Error fetching coupon codes:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch coupon codes",
            error: error.message
        });
    }
};

exports.getCouponCodeById = async (req, res) => {
    try {
        const couponId = req.params.id;
        
        const couponCode = await models.CouponCode.findByPk(couponId);
        
        if (!couponCode) {
            return res.status(404).json({
                status: false,
                message: 'Coupon code not found'
            });
        }
        
        return res.status(200).json({
            status: true,
            message: "Coupon code fetched successfully",
            data: couponCode
        });
    } catch (error) {
        console.error("Error fetching coupon code:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch coupon code",
            error: error.message
        });
    }
};

exports.addCouponCode = async (req, res) => {
    try {
        console.log('Received request body:', JSON.stringify(req.body));
        const { code, discountType, discountValue, minOrderAmount, maxUsagePerUser, expiryDate, isActive } = req.body;

        // Validate required fields
        if (!code || !discountType || !discountValue) {
            return res.status(400).json({ 
                status: false, 
                message: "Code, discount type, and discount value are required." 
            });
        }

        // Validate discount type
        if (!['percentage', 'fixed'].includes(discountType)) {
            return res.status(400).json({ 
                status: false, 
                message: "Discount type must be either 'percentage' or 'fixed'." 
            });
        }

        // Validate discount value
        if (discountType === 'percentage' && (discountValue <= 0 || discountValue > 100)) {
            return res.status(400).json({ 
                status: false, 
                message: "Percentage discount must be between 0 and 100." 
            });
        }

        // Check if coupon code already exists
        const existingCode = await models.CouponCode.findOne({
            where: { code }
        });

        if (existingCode) {
            return res.status(400).json({ 
                status: false, 
                message: "Coupon code already exists." 
            });
        }

        // Create new coupon code
        const newCouponCode = await models.CouponCode.create({
            code,
            discountType,
            discountValue,
            minOrderAmount,
            maxUsagePerUser: maxUsagePerUser || 1,
            expiryDate,
            isActive: isActive !== undefined ? isActive : true
        });

        return res.status(201).json({ 
            status: true, 
            message: "Coupon code added successfully.", 
            data: newCouponCode 
        });

    } catch (error) {
        console.error("Error adding coupon code:", error);
        return res.status(500).json({ 
            status: false, 
            message: "Failed to add coupon code",
            error: error.message
        });
    }
};

exports.updateCouponCode = async (req, res) => {
    try {
        const couponId = req.params.id;
        const { code, discountType, discountValue, minOrderAmount, maxUsagePerUser, expiryDate, isActive } = req.body;

        // Find the coupon code first
        const couponCode = await models.CouponCode.findByPk(couponId);
        
        if (!couponCode) {
            return res.status(404).json({
                status: false,
                message: 'Coupon code not found'
            });
        }

        // Validate discount type if provided
        if (discountType && !['percentage', 'fixed'].includes(discountType)) {
            return res.status(400).json({ 
                status: false, 
                message: "Discount type must be either 'percentage' or 'fixed'." 
            });
        }

        // Validate discount value if provided and it's percentage
        if (discountValue !== undefined && discountType === 'percentage' && (discountValue <= 0 || discountValue > 100)) {
            return res.status(400).json({ 
                status: false, 
                message: "Percentage discount must be between 0 and 100." 
            });
        }

        // Check if new code already exists (if code is being updated)
        if (code && code !== couponCode.code) {
            const existingCode = await models.CouponCode.findOne({
                where: { code }
            });

            if (existingCode) {
                return res.status(400).json({ 
                    status: false, 
                    message: "Coupon code already exists." 
                });
            }
        }
        
        // Update the coupon code
        await couponCode.update({
            code: code || couponCode.code,
            discountType: discountType || couponCode.discountType,
            discountValue: discountValue || couponCode.discountValue,
            minOrderAmount: minOrderAmount !== undefined ? minOrderAmount : couponCode.minOrderAmount,
            maxUsagePerUser: maxUsagePerUser || couponCode.maxUsagePerUser,
            expiryDate: expiryDate !== undefined ? expiryDate : couponCode.expiryDate,
            isActive: isActive !== undefined ? isActive : couponCode.isActive
        });
        
        return res.status(200).json({
            status: true,
            message: "Coupon code updated successfully",
            data: couponCode
        });
    } catch (error) {
        console.error("Error updating coupon code:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to update coupon code",
            error: error.message
        });
    }
};

exports.deleteCouponCode = async (req, res) => {
    try {
        const couponId = req.params.id;
        
        // Find the coupon code first
        const couponCode = await models.CouponCode.findByPk(couponId);
        
        if (!couponCode) {
            return res.status(404).json({
                status: false,
                message: 'Coupon code not found'
            });
        }
        
        // Delete the coupon code
        await couponCode.destroy();
        
        return res.status(200).json({
            status: true,
            message: "Coupon code deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting coupon code:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to delete coupon code",
            error: error.message
        });
    }
};

exports.getSellers = async (req, res) => {
    try {
        // Find all users with role="seller"
        const sellers = await models.User.findAll({
            where: { role: 'seller' },
            attributes: [
                'id', 'name', 'email', 'mobile', 'isActive', 'createdAt', 'updatedAt',
                [
                    sequelize.literal(`(
                        SELECT COUNT(*)
                        FROM "Products"
                        WHERE "Products"."sellerId" = "User"."id"
                    )`),
                    'productCount'
                ]
            ],
            order: [['createdAt', 'DESC']]
        });
        
        return res.status(200).json({
            message: "Sellers fetched successfully",
            count: sellers.length,
            data: sellers
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            status: false,
            message: "Failed to fetch sellers",
            error: err.message
        });
    }
};

exports.updateSellerStatus = async (req, res) => {
    try {
        const sellerId = req.params.id;
        const { isActive } = req.body;
        
        // Update the seller's status
        const seller = await models.User.findByPk(sellerId);
        
        if (!seller) {
            return res.status(404).json({
                status: false,
                message: "Seller not found"
            });
        }
        
        if (seller.role !== 'seller') {
            return res.status(400).json({
                status: false,
                message: "User is not a seller"
            });
        }
        
        // Update the status
        await seller.update({ isActive });
        
        return res.status(200).json({
            status: true,
            message: `Seller ${isActive ? 'activated' : 'deactivated'} successfully`,
            data: {
                id: seller.id,
                name: seller.name,
                email: seller.email,
                isActive: seller.isActive,
                updatedAt: seller.updatedAt
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            status: false,
            message: "Failed to update seller status",
            error: err.message
        });
    }
};

exports.deleteSeller = async (req, res) => {
    try {
        const sellerId = req.params.id;
        console.log("Attempting to delete seller with ID:", sellerId);
        
        // Find the seller without associations first
        const seller = await models.User.findByPk(sellerId);
        
        if (!seller) {
            return res.status(404).json({
                status: false,
                message: "Seller not found"
            });
        }
        
        if (seller.role !== 'seller') {
            return res.status(400).json({
                status: false,
                message: "User is not a seller"
            });
        }
        
        // Fetch the seller's reviews, razorpay history, and addresses separately
        const sellerReviews = await models.Review.findAll({ where: { userId: sellerId } });
        const sellerRazorpayHistory = await models.RazorpayHistory.findAll({ where: { userId: sellerId } });
        const sellerAddresses = await models.Address.findAll({ where: { userId: sellerId } });
        
        // Fetch the seller's products
        const sellerProducts = await models.Product.findAll({ where: { sellerId: sellerId } });
        
        // Check if seller has existing products with orders
        const productsWithOrders = await models.Product.findOne({
            where: { sellerId: sellerId },
            include: [{
                model: models.OrderItem,
                required: true
            }]
        });
        
        if (productsWithOrders) {
            console.log("Seller has products with existing orders, deactivating instead of deleting");
            await seller.update({ isActive: false });
            
            return res.status(200).json({
                status: true,
                message: "Seller has products with existing orders and cannot be deleted. The account has been deactivated instead.",
                wasDeactivated: true
            });
        }
        
        // Delete associated data manually to ensure proper cascade
        const transaction = await sequelize.transaction();
        
        try {
            // Delete all associated data
            if (sellerProducts && sellerProducts.length > 0) {
                // For each product, we need to delete its related data
                for (const product of sellerProducts) {
                    await models.ProductImage.destroy({ where: { productId: product.id }, transaction });
                    await models.ProductVariant.destroy({ where: { productId: product.id }, transaction });
                    await models.CartItem.destroy({ where: { productId: product.id }, transaction });
                    await models.Wishlist.destroy({ where: { productId: product.id }, transaction });
                    await models.DiscountTable.destroy({ where: { productId: product.id }, transaction });
                    await models.LinkedProducts.destroy({ 
                        where: { 
                            [Op.or]: [
                                { productId: product.id },
                                { linkedProductId: product.id }
                            ]
                        }, 
                        transaction 
                    });
                }
                
                // Then delete all products of this seller
                await models.Product.destroy({ where: { sellerId: sellerId }, transaction });
            }
            
            if (sellerReviews && sellerReviews.length > 0) {
                await models.Review.destroy({ where: { userId: sellerId }, transaction });
            }
            
            if (sellerRazorpayHistory && sellerRazorpayHistory.length > 0) {
                await models.RazorpayHistory.destroy({ where: { userId: sellerId }, transaction });
            }
            
            if (sellerAddresses && sellerAddresses.length > 0) {
                await models.Address.destroy({ where: { userId: sellerId }, transaction });
            }
            
            // Delete any cart items where the user is a seller
            await models.CartItem.destroy({ where: { userId: sellerId }, transaction });
            
            // Delete any orders where the user is a seller
            await models.Order.destroy({ where: { userId: sellerId }, transaction });
            
            // Delete any applied coupons
            await models.AppliedCoupon.destroy({ where: { userId: sellerId }, transaction });
            
            // Delete any wishlists
            await models.Wishlist.destroy({ where: { userId: sellerId }, transaction });
            
            // Finally delete the seller
            await seller.destroy({ transaction });
            
            // Commit transaction
            await transaction.commit();
            
            return res.status(200).json({
                status: true,
                message: "Seller and all associated data deleted successfully"
            });
        } catch (destroyError) {
            // Rollback transaction on error
            await transaction.rollback();
            console.error("Error during transaction:", destroyError);
            
            // If deletion fails, deactivate the user instead
            await seller.update({ isActive: false });
            
            return res.status(200).json({
                status: true,
                message: "Seller could not be deleted due to database constraints. The account has been deactivated instead.",
                wasDeactivated: true
            });
        }
    } catch (err) {
        console.error("Failed to delete seller:", err);
        res.status(500).json({
            status: false,
            message: "Failed to delete seller",
            error: err.message,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
};

exports.addSeller = async (req, res) => {
    try {
        const { name, email, password, mobile } = req.body;
        
        // Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                status: false,
                message: "Name, email, and password are required"
            });
        }
        
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                status: false,
                message: "Invalid email format"
            });
        }
        
        // Check if the email already exists
        const existingUser = await models.User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({
                status: false,
                message: "Email is already registered"
            });
        }
        
        // Validate mobile number if provided
        if (mobile) {
            // Check if mobile already exists
            const existingMobile = await models.User.findOne({ where: { mobile } });
            if (existingMobile) {
                return res.status(400).json({
                    status: false,
                    message: "Mobile number is already registered"
                });
            }
            
            // Validate mobile format (10-15 digits)
            const mobileRegex = /^[0-9]{10,15}$/;
            if (!mobileRegex.test(mobile)) {
                return res.status(400).json({
                    status: false,
                    message: "Mobile number should be between 10 and 15 digits"
                });
            }
        }
        
        // Hash the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        // Create the new seller
        const newSeller = await models.User.create({
            name,
            email,
            password: hashedPassword,
            mobile,
            role: "seller",
            isActive: true
        });
        
        // Return success response without password
        return res.status(201).json({
            status: true,
            message: "Seller created successfully",
            data: {
                id: newSeller.id,
                name: newSeller.name,
                email: newSeller.email,
                mobile: newSeller.mobile,
                role: newSeller.role,
                isActive: newSeller.isActive,
                createdAt: newSeller.createdAt
            }
        });
    } catch (err) {
        console.error("Failed to create seller:", err);
        res.status(500).json({
            status: false,
            message: "Failed to create seller",
            error: err.message
        });
    }
};

exports.getSellerProductsCount = async (req, res) => {
    try {
        const sellerId = req.params.id;
        
        // Validate that sellerId is provided
        if (!sellerId) {
            return res.status(400).json({
                status: false,
                message: "Seller ID is required"
            });
        }
        
        // First check if the seller exists and is a seller
        const seller = await models.User.findOne({
            where: { 
                id: sellerId,
                role: 'seller'
            },
            attributes: ['id', 'name', 'email']
        });
        
        if (!seller) {
            return res.status(404).json({
                status: false,
                message: "Seller not found"
            });
        }
        
        // Count the products for this seller
        const productCount = await models.Product.count({
            where: { sellerId: sellerId }
        });
        
        return res.status(200).json({
            status: true,
            message: "Seller product count retrieved successfully",
            data: {
                sellerId: seller.id,
                sellerName: seller.name,
                sellerEmail: seller.email,
                productCount: productCount
            }
        });
    } catch (err) {
        console.error("Failed to get seller product count:", err);
        res.status(500).json({
            status: false,
            message: "Failed to get seller product count",
            error: err.message
        });
    }
};

exports.getFeaturedProducts = async (req, res) => {
    try {
      const role = res.locals.jwtPayload.role;
      let whereCondition = { isActive: true, isFeatured: true };
  
      if (role === "sellere") {
        whereCondition["createdBy"] = role;
      }
  
      const limit = parseInt(req.query.limit) || 5;
  
      const featuredProducts = await models.Product.findAll({
        where: whereCondition,
        attributes: ["id", "name", "basePrice", "mrp"],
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
          }
        ],
        limit: limit
      });
  
      const formattedProducts = featuredProducts.map(product => {
        return {
          id: product.id,
          title: product.name,
          category: product.SubCategory?.name || "Unknown",
          categoryId: product.SubCategory?.id || null,
          image: product.ProductImages?.[0]?.url || null,
          mrp: product.mrp,
          actualPrice: product.basePrice,
          salesCount: 0 // Placeholder
        };
      });
  
      console.log("Featured Products:", formattedProducts);
      res.send({ status: true, data: formattedProducts });
    } catch (error) {
      console.error("Error fetching featured products:", error);
      res.status(500).json({ status: false, message: "Failed to fetch featured products" });
    }
  };
  
exports.AddQuestion=async(req,res)=>{
    try{

        const data =req.body;
       const faq= await models.FAQS.create(req.body);
       if(faq){
        res.send({status:true,message:"Question added successfully!"})
        }else{
            res.send({status:false,message:"unable to add question."})
        }
    }catch(error){
        console.log("unable to add question "+error.message);
    }
  }

exports.getQuestionList=async(req,res)=>{
    try{
        const faq= await models.FAQS.findAll();
        if(faq){
         res.send({status:true,data:faq})
         }else{
             res.send({status:false,message:"there are no questiopns."})
         }
    }catch(error){
        console.log("there are no question "+error.message);
    }
  }

exports.updateQuestion = async (req, res) => {
    try {
        const id = req.params.id;
        const updatedData = req.body;

        const [updated] = await models.FAQS.update(updatedData, {
            where: { id }
        });

        if (updated) {
            res.send({ status: true, message: "Question updated successfully!" });
        } else {
            res.send({ status: false, message: "Unable to update question. Question may not exist." });
        }
    } catch (error) {
        console.log("Error updating question: " + error.message);
        res.status(500).send({ status: false, message: "Internal server error." });
    }
};


exports.deleteQuestion = async (req, res) => {
    try {
        const id = req.params.id;

        const deleted = await models.FAQS.destroy({
            where: { id }
        });

        if (deleted) {
            res.send({ status: true, message: "Question deleted successfully!" });
        } else {
            res.send({ status: false, message: "Unable to delete question. Question may not exist." });
        }
    } catch (error) {
        console.log("Error deleting question: " + error.message);
        res.status(500).send({ status: false, message: "Internal server error." });
    }
};


// CREATE
exports.AddSettings = async (req, res) => {
    try {
      // Validate the required fields
      if (!req.body.email) {
        return res.status(400).json({
          status: false,
          message: "Email is required"
        });
      }
  
      const newSettings = await models.Settings.create(req.body);
      return res.status(201).json({
        status: true,
        message: "Settings created successfully",
        data: newSettings,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };
  
  // UPDATE
  exports.updateSettings = async (req, res) => {
    try {
      const settingsId = req.params.id;
  
      const setting = await models.Settings.findByPk(settingsId);
      if (!setting) {
        return res.status(404).json({ 
          status: false,
          message: "Settings not found" 
        });
      }
  
      // Update with provided data
      const updatedData = req.body.data || req.body;
      await models.Settings.update(updatedData, {where: {id: settingsId}});
  
      // Fetch the updated settings
      const updatedSetting = await models.Settings.findByPk(settingsId);
  
      return res.status(200).json({
        status: true,
        message: "Settings updated successfully",
        data: updatedSetting,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };
  
  // GET ALL (active only)
  exports.getSettings = async (req, res) => {
    try {
      const settings = await models.Settings.findAll({
        where: { is_Active: true },
        order: [['createdAt', 'DESC']],
        attributes: [
          'id', 
          'header_logo', 
          'footer_logo', 
          'phone', 
          'email', 
          'company_name', 
          'contact_address', 
          'shipping_amount', 
          'Privacy_policy', 
          'Returns_Exchange', 
          'Terms_and_conditions', 
          'is_Active',
          'createdAt',
          'updatedAt'
        ]
      });
  
      return res.status(200).json({
        status: true,
        message: "Settings fetched successfully",
        data: settings,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };
  
  // GET BY ID
  exports.getSettingById = async (req, res) => {
    try {
      const setting = await models.Settings.findByPk(req.params.id, {
        attributes: [
          'id', 
          'header_logo', 
          'footer_logo', 
          'phone', 
          'email', 
          'company_name', 
          'contact_address', 
          'shipping_amount', 
          'Privacy_policy', 
          'Returns_Exchange', 
          'Terms_and_conditions', 
          'is_Active',
          'createdAt',
          'updatedAt'
        ]
      });
      
      if (!setting) {
        return res.status(404).json({ 
          status: false,
          message: "Settings not found" 
        });
      }
  
      return res.status(200).json({
        status: true,
        message: "Settings fetched successfully",
        data: setting,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };
  
  // DELETE
  exports.deleteSettings = async (req, res) => {
    try {
      const settingsId = await models.Settings.findByPk(req.params.id);
      if (!settingsId) {
        return res.status(404).json({ 
          status: false,
          message: "Settings not found" 
        });
      }
  
      await models.Settings.update(
          { is_Active: false },
          { where: { id: req.params.id } }
        );
      return res.send({status: true, message: "Settings deleted successfully" });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };

exports.getReviewsByProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        const reviews = await models.Review.findAll({
            where: { productId },
            include: [
                { model: models.User, attributes: ['id', 'name', 'email'] }, // Optional, based on your User model
                { model: models.Product, attributes: ['id', 'name'] } // Optional
            ]
        });

        if (reviews && reviews.length > 0) {
            res.send({ status: true, data: reviews });
        } else {
            res.send({ status: false, message: "No reviews found for this product." });
        }
    } catch (error) {
        console.log("Error fetching reviews: " + error.message);
        res.status(500).send({ status: false, message: "Internal server error." });
    }
};

exports.updateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        const [updated] = await models.Review.update(
            { isActive },
            { where: { id } }
        );

        if (updated) {
            res.send({ status: true, message: "Review updated successfully." });
        } else {
            res.send({ status: false, message: "Review not found or update failed." });
        }
    } catch (error) {
        console.log("Error updating review: " + error.message);
        res.status(500).send({ status: false, message: "Internal server error." });
    }
};

exports.deleteRazorpay = async (req, res) => {
    try {
      const RazorpayId = await models.RazorpayMaster.findByPk(req.params.id);
      if (!RazorpayId) {
        return res.status(404).json({ message: "Razorpay record not found" });
      }
  
      await models.RazorpayMaster.update(
          { is_active: false },
          { where: { id: req.params.id } }
        );
      return res.send({status:true,message: "Razorpay record deleted successfully" });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };

  exports.getRazorpayDetails = async (req, res) => {
    try {
      const razorpayDetails = await models.RazorpayMaster.findAll({
        where: { is_active: true },
        order: [['createdAt', 'DESC']],
      });
  
      return res.send({
        message: "Razorpay Details fetched successfully",
        data: razorpayDetails,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };
  exports.addRazorpay = async (req, res) => {
    try {
      const newrazorpay = await models.RazorpayMaster.create(req.body);
      return res.send({status:true,
        message: "Razorpay record created successfully",
        data: newrazorpay,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };

  exports.updateRazorpay = async (req, res) => {
    try {
      const RazorpayId = req.params.id;
  
      const razorpay = await models.RazorpayMaster.findByPk(RazorpayId);
      if (!razorpay) {
        return res.status(404).json({ message: "Razorpay record not found" });
      }
  
      await models.RazorpayMaster.update(req.body.data,{where:{id:RazorpayId}});
  
      return res.status(200).json({
        message: "razorpay record updated successfully",
        data: razorpay,
      });
    } catch (err) {
      console.log(err);
      res.status(500).send(Common.formatError(err.message || err));
    }
  };

  exports.getProductDetails = async (req, res) => {
    try {
      const { id } = req.params;
  
      const product = await models.Product.findOne({
        where: { id, isActive: true },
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
            attributes: ["id", "rating", "comment", "createdAt", "isActive"],
            where: { isActive: true },
            required: false,
            include: [
              {
                model: models.User,
                attributes: ["id", "name"],
              },
            ],
          },
          {
            model: models.Product,
            as: "linkedProducts",
            attributes: ["id", "name", "basePrice", "mrp"],
            through: { attributes: [] },
            include: [
              {
                model: models.Category,
                as: "SubCategory",
                attributes: ["name"],
              },
              {
                model: models.ProductImage,
                attributes: ["url"],
                where: { isMain: true },
                required: false,
              },
            ],
          },
        ],
      });
  
      if (!product) {
        return res.status(404).json({ status: false, message: "Product not found" });
      }
  
      const reviews = product.Reviews || [];
      const totalReviews = reviews.length;
      let totalRating = 0;
      const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  
      const reviewList = reviews.map(review => {
        totalRating += review.rating;
        ratingCounts[review.rating] = (ratingCounts[review.rating] || 0) + 1;
  
        return {
          reviewerName: review.User ? review.User.name : "Anonymous",
          rating: review.rating,
          comment: review.comment,
          reviewDate: new Date(review.createdAt).toLocaleDateString("en-US", {
            year: "numeric", month: "long", day: "numeric"
          }),
        };
      });
  
      const averageRating = totalReviews > 0 ? (totalRating / totalReviews).toFixed(1) : 0;
  
      const ratingSummary = [];
      for (let i = 5; i >= 1; i--) {
        ratingSummary.push({
          stars: i,
          count: ratingCounts[i] || 0,
          percentage: totalReviews > 0 ? ((ratingCounts[i] || 0) / totalReviews) * 100 : 0,
        });
      }
  
      const mainImage = product.ProductImages.find(img => img.isMain) || null;
      const subImages = product.ProductImages.map(img => img.url);
  
      const linkedProducts = product.linkedProducts.map(lp => ({
        id: lp.id,
        name: lp.name,
        category: lp.SubCategory ? lp.SubCategory.name : null,
        image: lp.ProductImages.length > 0 ? lp.ProductImages[0].url : null,
        basePrice: lp.basePrice,
        mrp: lp.mrp,
      }));
  
      return res.json({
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
          subImages,
          reviews: {
            totalReviews,
            averageRating: parseFloat(averageRating),
            ratings: ratingSummary,
            reviewList,
          },
          linkedProducts,
        },
      });
    } catch (error) {
      console.error("Error in getProductDetails:", error);
      return res.status(500).json({ status: false, message: "Internal server error" });
    }
  };
  
// Warehouse Admin Controller
exports.getAllWarehouses = async (req, res) => {
    try {
        // Get role from JWT payload
        const role = res.locals.jwtPayload?.role;
        
        // Set up where condition based on role
        let whereCondition = {};
        if (role === "seller") {
            whereCondition.createdBy = role;
        }
        
        // Fetch warehouses
        const warehouses = await models.Warehouse.findAll({
            where: whereCondition,
            order: [['createdAt', 'DESC']]
        });
        
        return res.status(200).json({
            status: true,
            message: "Warehouses fetched successfully",
            data: warehouses
        });
    } catch (error) {
        console.error("Error fetching warehouses:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch warehouses",
            error: error.message
        });
    }
};

exports.getWarehouseById = async (req, res) => {
    try {
        const warehouseId = req.params.id;
        
        // Find the warehouse
        const warehouse = await models.Warehouse.findByPk(warehouseId);
        
        if (!warehouse) {
            return res.status(404).json({
                status: false,
                message: 'Warehouse not found'
            });
        }
        
        return res.status(200).json({
            status: true,
            message: "Warehouse fetched successfully",
            data: warehouse
        });
    } catch (error) {
        console.error("Error fetching warehouse:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to fetch warehouse",
            error: error.message
        });
    }
};

exports.addWarehouse = async (req, res) => {
    try {
        const { name, address, quantity, phoneNumber, email } = req.body;

        // Validate required fields
        if (!name || !address || !phoneNumber || !email) {
            return res.status(400).json({ 
                status: false, 
                message: "Required fields (name, address, phoneNumber, email) are missing." 
            });
        }
        
        // Get role from JWT payload for createdBy
        const role = res.locals.jwtPayload?.role;
        if (role) {
            req.body.createdBy = role;
        }

        // Create a new warehouse
        const newWarehouse = await models.Warehouse.create(req.body);

        return res.status(201).json({ 
            status: true, 
            message: "Warehouse added successfully.", 
            data: newWarehouse 
        });

    } catch (error) {
        console.error("Error adding warehouse:", error);
        return res.status(500).json({ 
            status: false, 
            message: "Failed to add warehouse",
            error: error.message
        });
    }
};

exports.updateWarehouse = async (req, res) => {
    try {
        const warehouseId = req.params.id;
        const { name, address, quantity, phoneNumber, email, isActive } = req.body;

        // Find the warehouse first
        const warehouse = await models.Warehouse.findByPk(warehouseId);
        
        if (!warehouse) {
            return res.status(404).json({
                status: false,
                message: 'Warehouse not found'
            });
        }
        
        // Get role from JWT payload for updatedBy
        const role = res.locals.jwtPayload?.role;
        if (role) {
            req.body.updatedBy = role;
        }
        
        // Update the warehouse
        await warehouse.update(req.body);
        
        return res.status(200).json({
            status: true,
            message: "Warehouse updated successfully",
            data: warehouse
        });
    } catch (error) {
        console.error("Error updating warehouse:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to update warehouse",
            error: error.message
        });
    }
};

exports.deleteWarehouse = async (req, res) => {
    try {
        const warehouseId = req.params.id;
        
        // Find the warehouse first
        const warehouse = await models.Warehouse.findByPk(warehouseId);
        
        if (!warehouse) {
            return res.status(404).json({
                status: false,
                message: 'Warehouse not found'
            });
        }
        
        // Delete the warehouse
        await warehouse.destroy();
        
        return res.status(200).json({
            status: true,
            message: "Warehouse deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting warehouse:", error);
        return res.status(500).json({
            status: false,
            message: "Failed to delete warehouse",
            error: error.message
        });
    }
};
  