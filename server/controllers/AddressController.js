const { Address, User } = require('../models');

// Create a new address
exports.createAddress = async (req, res) => {
    try {
        // Get user ID from JWT token - with fallback
        const userId =  res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        // Add userId to the request body
        req.body.data.userId = userId;

        // Check if this user has any default address
        const defaultAddressExists = await Address.findOne({
            where: { userId, isDefault: true }
        });

        // If no default address exists, set this one as default
        if (!defaultAddressExists) {
            req.body.isDefault = true;
        }

        // Create the address
        const address = await Address.create(req.body.data);
        console.log("Created address:", address);

        res.status(201).json({ status: true, data: address });
    } catch (error) {
        console.error("Error creating address:", error);
        res.status(400).json({
            status: false,
            message: "Failed to create address",
            error: error.message
        });
    }
};

// Get all addresses for logged-in user
exports.getAllAddresses = async (req, res) => {
    try {
        // Get user ID from JWT token - with fallback
        const userId = req.user?.id || res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        const addresses = await Address.findAll({
            where: { userId },
            attributes: ["id", "userId", "type", "isDefault", "firstName", "lastName", "companyName","gstNumber","email", "phone", "country", "streetAddress", "aptSuite", "city", "state", "postcode"],
            order: [["createdAt", "DESC"]]
        });

        console.log(`Fetched addresses for user ${userId}:`, addresses);

        res.status(200).json({ status: true, data: addresses });
    } catch (error) {
        console.error("Error fetching user addresses:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch addresses",
            error: error.message
        });
    }
};

// Get a specific address by ID
exports.getAddressById = async (req, res) => {
    try {
        const { id } = req.params;
        // Get user ID from JWT token - with fallback
        const userId = req.user?.id || res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        const address = await Address.findOne({
            where: { id, userId },
            attributes: ["id", "type", "isDefault", "firstName", "lastName", "companyName","gstNumber","email", "phone", "country", "streetAddress", "aptSuite", "city", "state", "postcode"]
        });

        if (!address) {
            return res.status(404).json({ status: false, message: "Address not found" });
        }

        res.status(200).json({ status: true, data: address });
    } catch (error) {
        console.error("Error fetching address:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch address",
            error: error.message
        });
    }
};

// Update an address
exports.updateAddress = async (req, res) => {
    try {
        const { id } = req.params;
        // Get user ID from JWT token - with fallback
        const userId = req.user?.id || res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        // Find the address
        const address = await Address.findOne({ where: { id, userId } });

        if (!address) {
            return res.status(404).json({ status: false, message: "Address not found" });
        }

        // Update the address
        await address.update(req.body);

        res.status(200).json({ status: true, data: address, message: "Address updated successfully" });
    } catch (error) {
        console.error("Error updating address:", error);
        res.status(400).json({
            status: false,
            message: "Failed to update address",
            error: error.message
        });
    }
};

// Delete an address
exports.deleteAddress = async (req, res) => {
    try {
        const { id } = req.params;
        // Get user ID from JWT token - with fallback
        const userId = req.user?.id || res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        // Find the address
        const address = await Address.findOne({ where: { id, userId } });

        if (!address) {
            return res.status(404).json({ status: false, message: "Address not found" });
        }

        // Check if this is the default address
        if (address.isDefault) {
            // Count the number of addresses the user has
            const addressCount = await Address.count({ where: { userId } });

            if (addressCount === 1) {
                // If this is the only address, don't allow deletion
                return res.status(400).json({
                    status: false,
                    message: "Cannot delete the only address. Please add another address first."
                });
            } else {
                // If this is the default address but not the only one, don't allow deletion unless another address is set as default
                return res.status(400).json({
                    status: false,
                    message: "Cannot delete default address. Please set another address as default first."
                });
            }
        }

        // Delete the address if it's not default
        await address.destroy();

        res.status(200).json({ status: true, message: "Address deleted successfully" });
    } catch (error) {
        console.error("Error deleting address:", error);
        res.status(500).json({
            status: false,
            message: "Failed to delete address",
            error: error.message
        });
    }
};

// Set default address
exports.setDefaultAddress = async (req, res) => {
    try {
        const { id } = req.params;
        // Get user ID from JWT token - with fallback
        const userId = req.user?.id || res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        // First, unset any existing default address
        await Address.update(
            { isDefault: false },
            { where: { userId, isDefault: true } }
        );

        // Then set the new default address
        const address = await Address.findOne({ where: { id, userId } });

        if (!address) {
            return res.status(404).json({ status: false, message: "Address not found" });
        }

        await address.update({ isDefault: true });

        res.status(200).json({
            status: true,
            data: address,
            message: "Default address updated successfully"
        });
    } catch (error) {
        console.error("Error setting default address:", error);
        res.status(500).json({
            status: false,
            message: "Failed to set default address",
            error: error.message
        });
    }
};

// Get default address
exports.getDefaultAddress = async (req, res) => {
    try {
        // Get user ID from JWT token - with fallback
        const userId = req.user?.id || res.locals.jwtPayload?.id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "User ID not found in token. Please log in again."
            });
        }

        const address = await Address.findOne({
            where: { userId, isDefault: true },
            attributes: ["id", "type", "isDefault", "firstName", "lastName", "companyName","gstNumber","email", "phone", "country", "streetAddress", "aptSuite", "city", "state", "postcode"]
        });

        if (!address) {
            return res.status(404).json({ status: false, message: "No default address found" });
        }

        res.status(200).json({ status: true, data: address });
    } catch (error) {
        console.error("Error fetching default address:", error);
        res.status(500).json({
            status: false,
            message: "Failed to fetch default address",
            error: error.message
        });
    }
};
