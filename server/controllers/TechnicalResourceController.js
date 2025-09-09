const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common');
const jwt = require("jsonwebtoken");

exports.getNewlyAddedTechnicalResources = async (req, res) => {
    try {
        const newlyAddedTechnicalResources = await models.TechnicalResource.findAll({
            attributes: ["id", "title", "type", "content", "imageUrl", "videoUrl", "downloadUrl", "resourceCategoryId"],
            order: [["createdAt", "DESC"]],
            limit: 6
        });

        // ✅ Format response explicitly
        const formattedResources = newlyAddedTechnicalResources.map(resource => ({
            id: resource.id,
            title: resource.title,
            type: resource.type,
            content: resource.content,
            imageUrl: resource.imageUrl,
            videoUrl: resource.videoUrl,
            downloadUrl: resource.downloadUrl,
            categoryId: resource.resourceCategoryId
        }));

        res.json({ status: true, data: formattedResources });
        console.log("Newly added technical resources:", formattedResources);

        // Log total count
        const count = await models.TechnicalResource.count();
        console.log("Total technical resources:", count);

    } catch (error) {
        console.error("Error fetching newly added technical resources:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch newly added technical resources",
            error: error.message
        });
    }
};

// Get all technical resources
exports.getAllTechnicalResources = async (req, res) => {
    try {
        const allTechnicalResources = await models.TechnicalResource.findAll({
            attributes: ["id", "title", "type", "content", "imageUrl", "videoUrl", "downloadUrl"],
            include: [
                {
                    model: models.ResourceCategory,
                    attributes: ["id", "name"],
                    as: "resourceCategory"
                }
            ],
            order: [["createdAt", "DESC"]],
        });

        // ✅ Format response explicitly
        const formattedResources = allTechnicalResources.map(resource => ({
            id: resource.id,
            title: resource.title,
            type: resource.type,
            content: resource.content,
            imageUrl: resource.imageUrl,
            videoUrl: resource.videoUrl,
            downloadUrl: resource.downloadUrl,
            category: resource.resourceCategory ? {
                id: resource.resourceCategory.id,
                name: resource.resourceCategory.name
            } : null
        }));

        res.json({ status: true, data: formattedResources });
        console.log("All technical resources:", formattedResources);

        // Log total count
        const count = await models.TechnicalResource.count();
        console.log("Total technical resources:", count);

    } catch (error) {
        console.error("Error fetching all technical resources:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch technical resources",
            error: error.message
        });
    }
};


// Get a technical resource by ID
exports.getTechnicalResourceById = async (req, res) => {
    try {
        const resource = await models.TechnicalResource.findByPk(req.params.id, {
            include: {
                model: models.ResourceCategory,
                attributes: ["id", "name"],
                as: "resourceCategory"
            }
        });

        if (!resource) {
            return res.status(404).json({ status: false, message: "Resource not found" });
        }

        // ✅ Format response explicitly
        const formattedResource = {
            id: resource.id,
            title: resource.title,
            type: resource.type,
            keywords: resource.keywords, 
            content: resource.content,
            imageUrl: resource.imageUrl,
            videoUrl: resource.videoUrl,
            downloadUrl: resource.downloadUrl,
            category: resource.resourceCategory ? {
                id: resource.resourceCategory.id,
                name: resource.resourceCategory.name
            } : null
        };

        res.json({ status: true, data: formattedResource });

    } catch (error) {
        console.error("Error fetching technical resource by ID:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch resource",
            error: error.message
        });
    }
};

// Get technical resources by category ID
exports.getResourcesByCategory = async (req, res) => {
    try {
        const { categoryId } = req.params;
        
        // Fetch resources with category details
        const resources = await models.TechnicalResource.findAll({
            where: { resourceCategoryId: categoryId },
            attributes: ["id", "title", "content", "imageUrl", "videoUrl", "downloadUrl"],
            include: [
                {
                    model: models.ResourceCategory,
                    as: "resourceCategory",
                    attributes: ["id", "name"],
                }
            ],
            order: [["title", "ASC"]]
        });

        // If no resources found
        if (!resources.length) {
            return res.json({ status: false, message: "No resources found for this category." });
        }

        // Format response to include category info
        const formattedData = {
            category: {
                id: resources[0].resourceCategory?.id || categoryId,
                name: resources[0].resourceCategory?.name || "Unknown Category"
            },
            resources: resources.map(resource => ({
                id: resource.id,
                title: resource.title,
                content: resource.content,
                imageUrl: resource.imageUrl,
                videoUrl: resource.videoUrl,
                downloadUrl: resource.downloadUrl
            }))
        };

        res.json({ status: true, data: formattedData });

        console.log(`Fetched resources for category ${categoryId}:`, formattedData);
    } catch (error) {
        console.error("Error fetching resources:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch resources",
            error: error.message
        });
    }
};



exports.getAllCategories = async (req, res) => {
    try {
        const categories = await models.ResourceCategory.findAll({
            attributes: ["id", "name"], // Fetch only required fields
            order: [["name", "ASC"]] // Sort alphabetically
        });

        res.json({ status: true, data: categories });
        console.log("Fetched categories:", categories);

    } catch (error) {
        console.error("Error fetching categories:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch categories",
            error: error.message
        });
    }
};

exports.getTechnicalResourceForReadMore = async (req, res) => {
    try {
        const { id } = req.params; // Get the resource ID from request parameters

        // Fetch the technical resource along with category details
        const resource = await models.TechnicalResource.findByPk(id, {
            attributes: ["id", "title", "content", "imageUrl","keywords","videoUrl", "downloadUrl"], // Select required fields
            include: [
                {
                    model: models.ResourceCategory,
                    as: "resourceCategory",
                    attributes: ["id", "name"] // Fetch category ID & Name
                }
            ]
        });

        if (!resource) {
            return res.status(404).json({ status: false, message: "Resource not found" });
        }

        // Format response to include category details
        const formattedResource = {
            id: resource.id,
            title: resource.title,
            keywords: resource.keywords,
            content: resource.content,
            imageUrl: resource.imageUrl,
            videoUrl: resource.videoUrl,
            downloadUrl: resource.downloadUrl,
            category: resource.resourceCategory
                ? { id: resource.resourceCategory.id, name: resource.resourceCategory.name }
                : null // Handle case where category is missing
        };

        res.json({ status: true, data: formattedResource });
    } catch (error) {
        console.error("Error fetching technical resource:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch resource",
            error: error.message
        });
    }
};

