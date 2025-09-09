const { User, sequelize } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');

/**
 * Get user profile by ID
 */
exports.getUserProfile = async (req, res) => {
    try {
        const userId = res.locals.jwtPayload.userId;

        const user = await User.findByPk(userId, {
            attributes: ['id', 'name', 'email', 'mobile', 'role', 'isActive', 'createdAt', 'updatedAt'],
        });

        if (!user) {
            return res.status(404).json({
                status: false,
                message: 'User not found'
            });
        }

        return res.status(200).json({
            status: true,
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

/**
 * Get user profile by specific ID (admin or authorized user)
 */
exports.getUserProfileById = async (req, res) => {
    try {
        const requestedUserId = req.params.userId;
        const currentUserId = res.locals.jwtPayload.userId;
        
        // Check if user is requesting their own profile
        // Convert to string before comparing to handle UUID comparisons
        if (String(requestedUserId) !== String(currentUserId)) {
            return res.status(403).json({
                status: false,
                message: 'You can only access your own profile'
            });
        }

        const user = await User.findByPk(requestedUserId, {
            attributes: ['id', 'name', 'email', 'mobile', 'role', 'isActive', 'createdAt', 'updatedAt'],
        });

        if (!user) {
            return res.status(404).json({
                status: false,
                message: 'User not found'
            });
        }

        return res.status(200).json({
            status: true,
            data: user
        });
    } catch (error) {
        console.error('Error fetching user profile by ID:', error);
        return res.status(500).json({
            status: false,
            message: 'Failed to fetch user profile',
            error: error.message
        });
    }
};

/**
 * Update user profile information
 */
exports.updateProfile = async (req, res) => {
    const transaction = await sequelize.transaction();
    
    try {
        // Allow updating either the current user or a specific user ID
        let userId;
        if (req.params.userId) {
            // If updating a specific user, check if it's the current user
            const requestedUserId = req.params.userId;
            const currentUserId = res.locals.jwtPayload.userId;
            
            // Convert to string before comparing to handle UUID comparisons
            if (String(requestedUserId) !== String(currentUserId)) {
                await transaction.rollback();
                return res.status(403).json({
                    status: false,
                    message: 'You can only update your own profile'
                });
            }
            userId = requestedUserId;
        } else {
            // Default to updating current user
            userId = res.locals.jwtPayload.userId;
        }
        
        const { name, mobile } = req.body;

        // Find the user
        const user = await User.findByPk(userId, { transaction });
        
        if (!user) {
            await transaction.rollback();
            return res.status(404).json({
                status: false,
                message: 'User not found'
            });
        }

        // Check if mobile number already exists for another user
        if (mobile && mobile !== user.mobile) {
            const mobileExists = await User.findOne({
                where: {
                    mobile,
                    id: { [Op.ne]: userId }
                },
                transaction
            });

            if (mobileExists) {
                await transaction.rollback();
                return res.status(400).json({
                    status: false,
                    message: 'Mobile number is already in use by another account'
                });
            }
        }

        // Update user information (email is not included - it's read-only)
        await User.update(
            {
                name: name || user.name,
                mobile: mobile || user.mobile
            },
            {
                where: { id: userId },
                transaction
            }
        );

        // Fetch the updated user
        const updatedUser = await User.findByPk(userId, {
            attributes: ['id', 'name', 'email', 'mobile', 'role', 'isActive', 'createdAt', 'updatedAt'],
            transaction
        });

        await transaction.commit();

        return res.status(200).json({
            status: true,
            message: 'Profile updated successfully',
            data: updatedUser
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Error updating profile:', error);
        return res.status(500).json({
            status: false,
            message: 'Failed to update profile',
            error: error.message
        });
    }
};

/**
 * Change user password
 */
exports.changePassword = async (req, res) => {
    const transaction = await sequelize.transaction();
    
    try {
        const userId = res.locals.jwtPayload.userId;
        const { currentPassword, newPassword, confirmPassword } = req.body;

        // Validate password inputs
        if (!currentPassword || !newPassword || !confirmPassword) {
            await transaction.rollback();
            return res.status(400).json({
                status: false,
                message: 'Current password, new password, and confirm password are required'
            });
        }

        if (newPassword !== confirmPassword) {
            await transaction.rollback();
            return res.status(400).json({
                status: false,
                message: 'New password and confirm password do not match'
            });
        }

        // Find the user
        const user = await User.findByPk(userId, { transaction });
        
        if (!user) {
            await transaction.rollback();
            return res.status(404).json({
                status: false,
                message: 'User not found'
            });
        }

        // Verify current password
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
        
        if (!isPasswordValid) {
            await transaction.rollback();
            return res.status(400).json({
                status: false,
                message: 'Current password is incorrect'
            });
        }

        // Validate password complexity
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            await transaction.rollback();
            return res.status(400).json({
                status: false,
                message: 'Password must be at least 8 characters, contain one letter, one number, and one special character'
            });
        }

        // Hash the new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update the password
        await User.update(
            { password: hashedPassword },
            {
                where: { id: userId },
                transaction
            }
        );

        await transaction.commit();

        return res.status(200).json({
            status: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Error changing password:', error);
        return res.status(500).json({
            status: false,
            message: 'Failed to change password',
            error: error.message
        });
    }
};

/**
 * Upload profile picture
 */
exports.uploadProfilePicture = async (req, res) => {
    const transaction = await sequelize.transaction();
    
    try {
        const userId = res.locals.jwtPayload.userId;
        
        // Check if a file was uploaded
        if (!req.file) {
            await transaction.rollback();
            return res.status(400).json({
                status: false,
                message: 'No file uploaded'
            });
        }

        // Get file information
        const { filename, path: filePath } = req.file;
        
        // Find the user
        const user = await User.findByPk(userId, { transaction });
        
        if (!user) {
            // Delete the uploaded file if user not found
            fs.unlinkSync(filePath);
            await transaction.rollback();
            
            return res.status(404).json({
                status: false,
                message: 'User not found'
            });
        }
        
        // Delete old profile picture if it exists
        if (user.profilePicture) {
            const oldPicturePath = path.join(__dirname, '../../uploads/profile', path.basename(user.profilePicture));
            
            if (fs.existsSync(oldPicturePath)) {
                fs.unlinkSync(oldPicturePath);
            }
        }
        
        // Set the new profile picture path
        const profilePicturePath = `/uploads/profile/${filename}`;
        
        // Update the user record
        await User.update(
            { profilePicture: profilePicturePath },
            {
                where: { id: userId },
                transaction
            }
        );
        
        await transaction.commit();
        
        return res.status(200).json({
            status: true,
            message: 'Profile picture uploaded successfully',
            data: {
                profilePicture: profilePicturePath
            }
        });
    } catch (error) {
        await transaction.rollback();
        
        // Delete the uploaded file in case of error
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        
        console.error('Error uploading profile picture:', error);
        return res.status(500).json({
            status: false,
            message: 'Failed to upload profile picture',
            error: error.message
        });
    }
}; 