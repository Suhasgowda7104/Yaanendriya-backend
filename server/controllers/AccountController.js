const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const moment = require('moment');

const { Op, Sequelize } = require('sequelize');
const axios = require('axios');
const Email = require('../utils/email')

const sgMail = require("@sendgrid/mail");
// Controller method to check if mobile number exists
exports.CheckMobileExist = async (req, res) => {
    // console.log('CheckMobileExist API hit',req.query); 
    const MobileNumber = req.params.MobileNumber;

    try {
        const registration = await models.Registration.findOne({
            where: { MobileNumber: MobileNumber }
        });

        if (registration) {
            res.send({ status: true, Exist: 'Exist' });
        } else {
            res.send({ status: true, Exist: 'Not Exist' });
        }
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};
exports.GetCurrentDateTime = async (req, res) => {
    try {
        const CurrentDatetime = new Date();  // Get current date and time
        //  res.status(200).json({ CurrentDatetime });
        res.send({ status: true, showPwd: CurrentDatetime });
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};
exports.GenerateORResendOTP = async (req, res) => {
    try {
        const MobileNumber = req.params.MobileNumber;
        const otp = await Common.genrateOtp({ MobileNumber, hash: req.query.smshash });
        if (otp) {
            res.send({ status: true, message: `${otp} OTP Shared your mobile`, otp: otp });
        } else {
            res.send({ status: false, message: 'Params missing' });
        }
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};
exports.ValidateOtp = async (req, res) => {
    try {
        const data = req.body;
        console.log('Validate OTP request body:', data);
        
        // Check if required fields are present
        if (!data.type || !data.identifier || !data.otp || !data.otp_type) {
            console.log('Missing required fields for OTP validation');
            return res.status(400).send({ 
                success: false, 
                message: 'Missing required fields (type, identifier, otp, otp_type)', 
                time: new Date().getTime()
            });
        }
        
        const time = new Date().getTime();
        
        // Ensure OTP is treated as a string for consistent comparison
        const otpValue = data.otp.toString().trim();
        
        // Find the most recent OTP record
        let otpRecord;

        if (data.type === 'email') {
            console.log(`Looking for email OTP: ${data.identifier}, type: ${data.otp_type}`);
            otpRecord = await models.otp.findOne({
                where: {
                    email: data.identifier,
                    otp_type: data.otp_type,
                    is_validated: false
                },
                order: [['createdAt', 'DESC']]
            });
        } else if (data.type === 'mobile') {
            console.log(`Looking for mobile OTP: ${data.identifier}, type: ${data.otp_type}`);
            otpRecord = await models.otp.findOne({
                where: {
                    mobile: data.identifier,
                    otp_type: data.otp_type,
                    is_validated: false
                },
                order: [['createdAt', 'DESC']]
            });
        } else {
            return res.send({ 
                success: false, 
                message: `Invalid type: ${data.type}. Must be 'email' or 'mobile'`, 
                time 
            });
        }
        
        // Check if OTP record exists
        if (!otpRecord) {
            console.log(`No OTP record found for ${data.type}: ${data.identifier}`);
            return res.send({ 
                success: false, 
                message: 'No OTP found. Please request a new OTP.', 
                time 
            });
        }
        
        // Log detailed information about the OTP record
        console.log('Found OTP record:', {
            id: otpRecord.id,
            type: data.type,
            otp: otpRecord.otp,
            createdAt: otpRecord.createdAt,
            currentTime: new Date(),
            timeString: new Date().toString()
        });
        
        // Compare the OTPs as strings
        const storedOtp = otpRecord.otp.toString().trim();
        console.log(`Comparing OTPs: ${otpValue} (input) vs ${storedOtp} (stored)`);
        
        if (otpValue !== storedOtp) {
            console.log('OTP value mismatch');
            return res.send({ 
                success: false, 
                message: 'Invalid OTP', 
                time 
            });
        }
        
        // Check if OTP is expired (120 seconds / 2 minutes)
        const otpTime = new Date(otpRecord.createdAt).getTime();
        const diffSeconds = Math.floor((time - otpTime) / 1000);
        console.log(`OTP age: ${diffSeconds} seconds`);
        
        if (diffSeconds > 300) {
            console.log('OTP expired');
            return res.send({ 
                success: false, 
                message: 'OTP expired. Please request a new one.', 
                time 
            });
        }
        
        // Mark OTP as validated
        await models.otp.update(
            { is_validated: true },
            { where: { id: otpRecord.id } }
        );
        
        console.log('OTP validated successfully');
        return res.send({ 
            success: true, 
            message: 'OTP Validated', 
            time 
        });
    } catch (err) {
        console.log('Error in validateOtp:', err);
        return res.status(500).send({ 
            success: false, 
            message: 'An error occurred while validating OTP',
            error: err.message,
            time: new Date().getTime()
        });
    }
};
const { v4: uuidv4 } = require('uuid');

exports.Registration = async (req, res) => {
    try {
        // Handle both formats: either { data: { ... } } or direct body
        const data = req.body.data || req.body;
        const { name, email, password, confirmPassword, role, mobile } = data;
        console.log("Request Body:", req.body);

        // ✅ Default role to "buyer"
        const userRole = role || "buyer";

        // ✅ Validate required fields
        if (!name || name.trim() === "") {
            return res.status(400).json({ status: false, message: "Name is required" });
        }
        if (!mobile || mobile.trim() === "") {
            return res.status(400).json({ status: false, message: "Mobile is required" });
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

        // ✅ Check if the user already exists by email
        const existingUserByEmail = await models.User.findOne({ where: { email } });
        if (existingUserByEmail) {
            return res.status(400).json({ status: false, message: "User with this email already exists" });
        }

        // ✅ Check if the user already exists by mobile
        const existingUserByMobile = await models.User.findOne({ where: { mobile } });
        if (existingUserByMobile) {
            return res.status(400).json({ status: false, message: "User with this mobile number already exists" });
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
            mobile,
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
                mobile: user.mobile,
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

exports.Login = async (req, res) => {
    try {
        // Handle both formats: either { data: { email, password } } or { email, password }
        const data = req.body.data || req.body;
        
        const user = await models.User.findOne({
            where: { email: data.email?.toString() },
        });
        if (user) {
            if (!bcrypt.compareSync(data.password, user.password) && !data?.email) {
                return res.send({ status: false, message: 'Username or Password is incorrect' });
            }
            
            if (user.isActive) {
                // Social Login after mobile registered.
                const token = jwt.sign({ 
                    id: user.id,  // Use id instead of userId for consistency
                    userId: user.id, // Keep userId for backward compatibility 
                    name: user.name, 
                    email: user.email, 
                    role: user.role 
                }, process.env.JWT_KEY, { expiresIn: "365d" });

                // Create user info object
                const userInfo = {  
                    mobile: user.mobile, 
                    userId: user.id, // Keep userId for backward compatibility
                    id: user.id, 
                    role: user.role, 
                    email: user.email, 
                    name: user.name 
                };

                return res.send({
                    status: true,
                    message: "Login Successful",
                    token: token,
                    data: userInfo,     // Keep data for backward compatibility
                    user: userInfo      // Also include user for new code
                });
            } else {
                return res.send({
                    status: false,
                    message: !user.OtpVerification ? "Mobile verification is pending!.." : "Account deactivated!.."
                });
            }
        } else {
            return res.send({ status: false, message: 'User not found!' }, 404);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ 
            status: false, 
            message: "Login failed", 
            error: error.message 
        });
    }
};
exports.GetBannerLink = async (req, res) => {
    console.log('GetBannerLink API hit');
    const { MobileNumber } = req.query;

    try {
        const contentList = await models.ImageVideoMaster.findOne({
            where: { Status: true }
        });

        if (contentList) {
            res.send({ status: true, Exist: 'Exist' });
        } else {
            res.send({ status: true, Exist: 'Not Exist' });
        }
    } catch (err) {
        console.log(err);
        res.send(Common.formatError(err.error));
    }
};
exports.GetEducatorList = async (req, res) => {
    try {
        const Educators = await models.Registration.findAll({
            where: { Status: true, RoleID: '305997b3-cd95-419f-9282-15eddb3b3e44' }
        });
        console.log(Educators);
        if (Educators) {
            const List = Educators.map((Teachers) => ({
                Text: Teachers.Name,
                Value: Teachers.ID,
            }));
            res.send({ Status: true, Message: "Success", List });
        } else {
            res.send({ Status: false, Message: "unable to get DropDownList" });
        }
    } catch (err) { }
};
exports.GetStudentProfile = async (req, res) => {
    const UserID = res.locals.jwtPayload.userId;   // Assuming UserID is passed as a request parameter
    try {
        // Fetching user profile based on UserID
        const roles = await models.Registration.findAll({
            where: { ID: UserID }
            // attributes: ['Address', 'Email', 'MobileNumber', 'Name', 'Image', 'RefferalCode', 'OwnRefferalCode'],
        });
        if (!roles || roles.length === 0) {
            return res.status(404).json({ Message: 'User not found', Status: false });
        }
        // Creating profile array
        const profile = roles.map((li) => ({
            Address: li.Address,
            Email: li.Email,
            MobileNumber: li.MobileNumber,
            Name: li.Name,
            ProfileImage: li.Image,
            ReferralCode: li.RefferalCode,
            OwnReferralCode: li.OwnRefferalCode,
        }));
        const Message = 'Success';
        const Status = true;
        return res.status(200).json({ Message, Status, profile });
    } catch (error) {
        console.error(error);
        const Message = 'Failed';
        const Status = false;
        return res.status(500).json({ Message, Status, error: error.message });
    }
};
exports.UpdateStudentProfile = async (req, res) => {
    const { ProfileImage, Name, Address, Email, MobileNumber } = req.body;
    const StudentID = res.locals.jwtPayload.userId;
    try {
        // Validate the 'Name' field (only characters allowed)
        const characterOnly = /^[a-zA-Z]+([\s][a-zA-Z]+)*$/.test(Name);

        if (!characterOnly) {
            return res.status(400).json({
                Message: 'Please Update Only Characters in the Name field',
            });
        }

        // Check if the mobile number already exists for another user
        const mobileExist = await models.Registration.findOne({
            where: {
                MobileNumber: MobileNumber,
                ID: { [Op.ne]: StudentID },
            },
        });

        if (mobileExist) {
            return res.status(400).json({
                Status: false,
                Message: 'Mobile Number Already Taken',
            });
        }

        // Check if the email already exists for another user
        const emailExist = await models.Registration.findOne({
            where: {
                Email: Email,
                ID: { [Op.ne]: StudentID },
            },
        });

        if (emailExist) {
            return res.status(400).json({
                Status: false,
                Message: 'Email is Already Taken',
            });
        }

        // Find the student profile to update
        const studentProfile = await models.Registration.findOne({
            where: { ID: StudentID },
        });

        if (!studentProfile) {
            return res.status(404).json({
                Status: false,
                Message: 'Failed to Find Student Profile',
            });
        }

        // Update the student profile if everything is valid
        studentProfile.Name = Name;
        studentProfile.MobileNumber = MobileNumber;
        studentProfile.Address = Address;
        studentProfile.Email = Email;
        studentProfile.ModifiedBy = Email;
        studentProfile.Image = ProfileImage;
        studentProfile.ModifiedDate = moment().format('YYYY-MM-DD HH:mm:ss');
        studentProfile.Is_ProfileUpdate = true;

        // Save the changes
        await studentProfile.save();

        return res.status(200).json({
            Status: true,
            Message: 'Profile Updated Successfully',
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            Status: false,
            Message: 'Failed to Update Profile',
            error: error.message,
        });
    }
};
exports.ChangePassword = async (req, res) => {
    try {
        const UserID = res.locals.jwtPayload.userId;

        // Find the user with the given ID
        const user = await models.Registration.findOne({ where: { ID: UserID } });

        // If user is not found
        if (!user) {
            return res.status(404).send({
                status: false,
                message: "User not found"
            });
        }

        // Check if the old password matches the stored hash
        const checkPass = bcrypt.compareSync(req.body.OldPassword, user.Password);

        if (checkPass) {
            // Generate a new salt and hash the new password
            const salt = await bcrypt.genSalt(10);
            const passHash = await bcrypt.hash(req.body.NewPassword, salt);

            // Update the password in the database
            await models.Registration.update({ Password: passHash }, { where: { ID: UserID } });

            return res.send({
                status: true,
                message: "Password updated successfully"
            });
        } else {
            return res.send({
                status: false,
                message: "Wrong old password"
            });
        }

    } catch (err) {
        console.log(err);
        return res.status(500).send({
            status: false,
            message: "An error occurred",
            error: err.message
        });
    }
};
exports.IsValidReferralCode = async (req, res) => {
    try {
        const ReferralCode = req.params.ReferralCode; // Assuming the ReferralCode is passed as a query parameter

        // Check if the referral code exists
        const refExist = await models.Registration.findOne({
            where: {
                OwnRefferalCode: ReferralCode,
                RoleID: '5' // Assuming RoleID is a string, adjust if it's numeric
            },
            attributes: ['OwnRefferalCode'] // Only select OwnRefferalCode
        });

        if (refExist) {
            return res.status(200).json(true);
        } else {
            return res.status(200).json(false);
        }
    } catch (error) {
        console.error('Error in IsValidReferralCode:', error);
        return res.status(500).json(false);
    }
};
exports.GetIsPaidStudent = async (req, res) => {
    try {
        const studentID = res.locals.jwtPayload.userId;
        let isPaidStudent = "False";
        let alertMsg = "Kindly subscribe for Course/Exam to view question bank";
        // Find payment record for the student with a positive amount
        const exist = await models.UserPaymentMaster.findOne({
            where: {
                StudentID: studentID,
                PaidAmount: {
                    [Op.gt]: 0
                }
            }
        });
        if (exist) {
            isPaidStudent = "True";
        }
        const response = {
            Status: true,
            isPaidStudent,
            alertMsg
        };
        res.status(200).json(response);
    } catch (error) {
        const response = {
            Status: false,
            Message: "Failed"
        };
        res.status(500).json(response);
    }
};
// exports.GetAllFeedbackMaster= async (req, res) => {
//     try {
//         const feedbackList = await models.FeedbackMaster.findAll();
//         return res.status(200).json({ status: true, feedbackList });
//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({ status: false, message: "Failed to retrieve feedback", error: error.message });
//     }
// };

// // Create FeedbackMaster Entry
// exports.CreateFeedbackMaster = async (req, res) => {
//     try {
//         const { ExamID, FeedBack, FeedbackType, roleID } = req.body;
// const StudentID = res.locals.jwtPayload.userId;  
//         // Validate required fields
//         if (!StudentID || !FeedBack  || !FeedbackType) {
//              res.send({
//                 status: false,
//                 message: "Please provide all required fields: StudentID, FeedBack, CreatedBy, and FeedbackType."
//             });
//         }

//         // Create new feedback entry
//         const newFeedbackMaster = await models.FeedbackMaster.create({
//             ExamID,
//             StudentID,
//             FeedBack,
//             CreatedDate: new Date(), // Automatically set the current date as CreatedDate
//             CreatedBy:'USer',
//             FeedbackType,
//             roleID,
//             Status: true // Defaulting Status to true
//         });

//        res.send({
//             status: true,
//             message: "Feedback successfully created",
//             feedback: newFeedbackMaster
//         });

//     } catch (error) {
//         console.error(error);
//         res.send({
//             status: false,
//             message: "Failed to create feedback entry",
//             error: error.message
//         });
//     }
// };
// // Create FeedbackType Entry
// exports.CreateFeedbackType = async (req, res) => {
//     try {
//         const { FeedbackTypeName } = req.body;

//         // Validate required fields
//         if (!FeedbackTypeName) {
//             return res.status(400).json({
//                 status: false,
//                 message: "Please provide the FeedbackTypeName."
//             });
//         }

//         // Create new feedback type
//         const newFeedbackType = await models.FeedbackType.create({
//             FeedbackTypeName
//         });

//         return res.status(201).json({
//             status: true,
//             message: "FeedbackType successfully created",
//             feedbackType: newFeedbackType
//         });

//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({
//             status: false,
//             message: "Failed to create feedback type",
//             error: error.message
//         });
//     }
// };
exports.AdminLoginaa = async (req, res) => {
    try {
        const data = req.body;
        const user = await models.Registration.findOne({
            where: { MobileNumber: data.MobileNumber?.toString() },
            include: [
                {
                    model: models.Roles,
                    as: 'Roles',
                    attributes: ['Id', 'Role']
                }
            ]
        });
        if (user) {
            if (!bcrypt.compareSync(req.body.Password, user.Password) && !data?.email) {
                res.send({ status: false, message: 'Username or Password is incorrect' });

            }
            if (user.Status && user.OtpVerification) {
                console.log(data);
                console.log(user);
                // Social Login after mobile registered.
                if (data?.email && (!user.Email || user.Email === '') && data?.Email !== '') {
                    delete data.mobile;
                    delete data.password;
                    await models.Registration.update(data, { where: { ID: user.ID } });
                }

                const token = jwt.sign({ userId: user.ID, username: user.MobileNumber, role_id: user.RoleID, role: 'User' }, process.env.JWT_KEY, { expiresIn: "365d" });

                res.send({
                    status: true,
                    message: "Login Successful",
                    token: token,
                    data: { MobileNumber: user.MobileNumber, UserID: user.ID, Roleid: '1' }
                });
            } else {
                res.send({
                    status: false,
                    message: !user.OtpVerification ? "Mobile verification is pending!.." : "Account deactivated!.."
                });
            }
        } else {
            res.send({ status: false, message: 'Mobile number not found!' }, 404);
        }
    } catch (error) {
        console.log(error);
        res.send(Common.formatError(error.error));
    }
};
exports.AdminRegister = async (req, res) => {
    try {
        const data = req.body;
        const mobileNumber = data.Mobile?.toString(); // Get mobile number
        console.log(mobile_no, data);// Get mobile number
        // Check if the password exists before hashing
        if (!data.password) {
            return res.status(400).json({
                status: false,
                message: "Password is required"
            });
        }
        const checkUser = await models.Registration.findOne({ where: { mobile_no: mobileNumber } });
        if (!checkUser) {
            // Generate password hash
            const salt = await bcrypt.genSalt(10);
            const passHash = await bcrypt.hash(data.password, salt);
            data.password = passHash;
            try {
                // Find role 'User'
                const role = await models.Roles.findOne({ where: { Id: data.RoleID } });
                // Populate registration data
                // data.OtpVerification = true;
                // data.Status = true;
                // data.RoleID = role.Id; // Assuming Roles table has 'Id' as PK
                // // Handle email verification
                // if (data.Email) {
                //     data.is_email_verified = true;
                // } else {
                //     delete data.Email;
                // }
                // Create new user in Registration table
                const user = await models.Registration.create({
                    fname: data.fname,
                    lname: data.lname,
                    email: data.email,
                    password: data.password, // You may want to hash the password
                    mobile_no: data.mobile_no,
                    Image: data.Image || null, // Optional field
                    address: data.address || null, // Optional field
                    role_id: data.role_id,
                    Is_Active: data.Is_Active || true, // Default is true
                    created_by: data.created_by,
                    updated_by: data.updated_by || null,
                    created_at: new Date(),
                    updated_at: null
                });
                // const checkUserSubscribed = await models.CoursePurchasedThroughWebsite.findOne({
                //     where: {
                //         [Sequelize.Op.or]: [{ Email: data.Email }, { MobileNumber: mobileNumber }]
                //     }
                // });
                // if (checkUserSubscribed) {
                //     await models.CourseEnrollment.create({
                //         CourseID: checkUserSubscribed.CourseID,
                //         StudentID: user.ID,
                //         IsGrantAccess: true,
                //         CreatedDate: new Date(),
                //         CreatedBy: checkUserSubscribed.FullName,
                //         TransactionID: checkUserSubscribed.TransactionID,
                //         Status: true
                //     });
                //     await models.UserPaymentMaster.create({
                //         CourseID: checkUserSubscribed.CourseID,
                //         StudentID: user.ID,
                //         CreatedDate: new Date(),
                //         PaymentDate:checkUserSubscribed.createdAt,
                //         OrderID:checkUserSubscribed.TransactionID,
                //         PaidBy:'Student',
                //         CreatedBy: checkUserSubscribed.FullName,
                //         PaymentID: checkUserSubscribed.TransactionID,
                //         Status: true,
                //         PaidAmount:checkUserSubscribed.CourseCost
                //     });
                // }
                if (user) {
                    return res.status(200).json({
                        status: true,
                        message: 'Registered Successfully',
                        user: user // Returning created user (optional)
                    });
                } else {
                    return res.status(500).json({
                        status: false,
                        message: 'Registration failed, try again later'
                    });
                }
            } catch (err) {
                console.error(err);
                return res.status(500).json(Common.formatError(err.message)); // Format error using your Common utility
            }
        } else {
            return res.status(400).json({
                status: false,
                message: 'User already exists'
            });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json(Common.formatError(err.message)); // Handle general errors
    }
};
exports.AdminLogin = async (req, res) => {
    try {
        const data = req.body;
        const user = await models.Registration.findOne({
            where: { MobileNumber: data.MobileNumber?.toString() },
            include: [
                {
                    model: models.Roles,
                    as: 'Roles',
                    attributes: ['Id', 'Role']
                }
            ]
        });

        if (user) {
            if (!bcrypt.compareSync(req.body.Password, user.Password) && !data?.email) {
                return res.send({ status: false, message: 'Username or Password is incorrect' });
            }

            if (user.Status && user.OtpVerification) {
                // Social Login after mobile registration
                if (data?.email && (!user.Email || user.Email === '') && data?.Email !== '') {
                    delete data.mobile;
                    delete data.password;
                    await models.Registration.update(data, { where: { ID: user.ID } });
                }

                // Check role
                let Roleid = '';
                if (user.Roles && user.Roles.Role === 'Admin') {
                    Roleid = 1;
                } else {
                    Roleid = 2;
                }

                console.log(user.Roles.Role, Roleid);

                // Generate token
                const token = jwt.sign(
                    { userId: user.ID, username: user.MobileNumber, role_id: user.RoleID, role: user.Roles.Role },
                    process.env.JWT_KEY,
                    { expiresIn: "365d" }
                );

                return res.send({
                    status: true,
                    message: "Login Successful",
                    token: token,
                    data: { MobileNumber: user.MobileNumber, UserID: user.ID, Roleid: Roleid }
                });
            } else {
                return res.send({
                    status: false,
                    message: !user.OtpVerification ? "Mobile verification is pending!.." : "Account deactivated!.."
                });
            }
        } else {
            return res.status(404).send({ status: false, message: 'Mobile number not found!' });
        }
    } catch (error) {
        console.log(error);
        return res.send(Common.formatError(error));
    }
};

exports.GetDashboard = async (req, res) => {
    const StudentID = res.locals.jwtPayload.userId;

    if (!StudentID) {
        return res.status(400).json({ Message: "StudentID is required", Status: false });
    }

    try {
        const today = new Date();

        // Premium Courses
        const premiumCourses = await models.CourseMaster.findAll({
            include: [
                {
                    model: models.CourseEnrollment,
                    as: 'CourseEnrollment',
                    where: { StudentID, IsGrantAccess: true },
                },
                {
                    model: models.Registration,
                    as: 'Registration',
                    required: true,
                }
            ],
            where: {
                IsFree: false,
                IsQuestioBankCourse: false,
            },
            order: [['StartDate', 'ASC']]
        });

        // Free Courses
        const freeCourses = await models.CourseMaster.findAll({
            include: [
                {
                    model: models.CourseEnrollment,
                    as: 'CourseEnrollment',
                    where: { StudentID, IsGrantAccess: true },
                },
                {
                    model: models.Registration,
                    as: 'Registration',
                    required: true,
                }
            ],
            where: {
                IsFree: true,
                IsQuestioBankCourse: false,
            },
            order: [['StartDate', 'ASC']]
        });

        // Latest Courses
        const latestCourses = await models.CourseMaster.findAll({
            include: [
                {
                    model: models.Registration,
                    as: 'Registration',
                    required: true,
                }
            ],
            where: {
                IsFree: false,
                Status: true,
                StartDate: { [Op.gte]: today },
                IsQuestioBankCourse: false,
            },
            order: [['StartDate', 'ASC']]
        });

        // Upcoming Classes
        const upcomingClasses = await models.SubjectMaster.findAll({
            include: [
                {
                    model: models.Registration,
                    as: 'Registration',
                    required: true,
                }
            ],
            where: {
                Status: true,
                StartDate: { [Op.gte]: today },
            },
            order: [['StartDate', 'ASC']]
        });

        const subscribedExam = await models.ExamSubscriptionMaster.findAll({
            attributes: ['CourseID'],
            where: {
                StudentID: StudentID,
                Status: true
            }
        });

        // Extract subscribed course IDs into an array
        const subscribedExamIds = subscribedExam.map(course => course.CourseID);

        // Fetch exams based on the conditions
        const latestPaidExams = await models.ExamMaster.findAll({
            attributes: ['ID', 'Duration', 'EndDate', 'StartDate', 'Title', 'ExamCost'],
            where: {
                IsRecorded: false,
                IsFree: false,
                IsPremium: true,
                Status: true,
                ID: {
                    [Op.notIn]: subscribedExamIds
                }
            }
        });


        // const latestPaidExams = await models.ExamMaster.findAll({
        //     attributes: ['ID', 'Duration', 'EndDate', 'StartDate', 'Title', 'ExamCost'],
        //     where: {
        //         IsRecorded: false,
        //         IsFree: false,
        //         IsPremium: true,
        //         Status: true,
        //         ID: {
        //             [Op.notIn]: Sequelize.literal(`
        //                 SELECT CourseID
        //                 FROM ExamSubscriptionMaster
        //                 WHERE StudentID = ${Sequelize.escape(StudentID)} AND Status = 1
        //             `)
        //         }
        //     }
        // });
        // Latest Paid Exams
        // const latestPaidExams = await sequelize.query(
        //     'CALL Usp_LatestPremiumExams(:StudentID)',
        //     { replacements: { StudentID } }
        // );

        // Payment Gateway Keys
        const paymentGatewayKey = await models.PaymentGatewayMode.findOne({
            where: { Status: true },
            attributes: ['Key', 'KeySecret']
        });
        const enrolledCourses = await models.CourseEnrollment.findAll({
            attributes: ['CourseID'],
            where: {
                StudentID: StudentID,
                Status: true
            }
        });

        // Extract enrolled course IDs into an array
        const enrolledCourseIds = enrolledCourses.map(course => course.CourseID);

        // Fetch courses based on the conditions
        const Enrolled = await models.CourseMaster.findAll({
            attributes: ['ID', 'Duration', 'EndDate', 'StartDate', 'Title', 'CourseCost'],
            include: [{
                model: models.Registration,
                as: 'Registration',
                attributes: ['Name'],
                where: {
                    Status: true
                }
            }],
            where: {
                IsDashboardDisplay: true,
                IsFree: false,
                IsPremium: true,
                Status: true,
                ID: {
                    [Op.notIn]: enrolledCourseIds
                }
            }
        });
        const dashboard = {
            EnrolledFreeCourses: freeCourses,
            EnrolledPremiumCourses: premiumCourses,
            LatestCourses: latestCourses,
            UpcomingClasses: upcomingClasses,
            UpComingPremiumExams: latestPaidExams,
            KeyID: paymentGatewayKey ? paymentGatewayKey.Key : null,
            KeySecret: paymentGatewayKey ? paymentGatewayKey.KeySecret : null,
        };

        return res.status(200).json({ Message: "Success", Status: true, Dashboard: dashboard });
    } catch (error) {
        console.error('Error fetching dashboard:', error);
        return res.status(500).json({ Message: "Failed", Status: false });
    }
};
exports.validateToken = async (req, res) => {
    try {
        const token = req.headers['authorization']?.split(' ')[1]; // Get token from 'Authorization' header

        if (!token) {
            return res.status(401).json({ message: 'No token provided' });
        }

        jwt.verify(token, process.env.JWT_KEY, (err, decoded) => {
            if (err) {
                return res.status(401).json({ message: 'Invalid or expired token' });
            }

            // Attach the decoded data to the request object
            req.user = decoded; // Now you can access decoded user data in subsequent handlers
            next(); // Call the next middleware or route handler
        });
    } catch (error) {
        console.log(error);
        return res.send(Common.formatError(error));
    }
};


exports.genrateForgotPwd = async (req, res) => {
    try {
        const user = await models.Registration.findOne({
            where: { MobileNumber: req.body.MobileNumber }
        });

        if (!user) {
            console.log("User not found for MobileNumber:", req.body.MobileNumber);
            return res.send({ status: false, message: "Mobile number not available" });
        } else {


            storedPassword = Common.generateFourDigitNumber();
            console.log("Generated Password:", storedPassword);

            const salt = await bcrypt.genSalt(10);
            const passHash = await bcrypt.hash(storedPassword.toString(), salt);
            console.log("Hashed Password:", passHash);

            const updatePassword = await models.Registration.update(
                { Password: passHash },
                { where: { MobileNumber: req.body.MobileNumber } }
            );

            console.log("Password Updated:", updatePassword);

            const smsMsg = `Don't share your Password with Anyone, Your Password is: ${storedPassword}. Regards NPS Edge Technologies.`;

            const url = `https://api.textlocal.in/send/?apikey=NTE1MDU1NTI1YTc2NDQ2NTY2NmE3NzZhNmQ0OTY5Njg=&numbers=${req.body.MobileNumber}&sender=NPSEDG&message=${smsMsg}`;

            console.log("SMS API URL:", url);

            try {
                console.log("Sending SMS...");
                await axios.get(url);
                console.log("SMS Sent Successfully.");
            } catch (smsError) {
                console.error("Error sending SMS:", smsError);
            }

            res.send({ status: true, message: `Your password has been sent to your registered mobile number.` });
        }
    } catch (err) {
        console.error("Error in Forget Password:", err);
        res.send({ status: false, message: "An error occurred while retrieving the password." });
    }

};



exports.sendmail = async (req, res) => {
    try {

        const { name, email, phone, message } = req.body;
        template = 'NPS EDGE Tech';
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        const replaceElements = [
            { field: "##name##", value: name },
            { field: "##phone##", value: phone },
            { field: "##email##", value: process.env.MAIL_SENDER_EMAIL },
            { field: "##message##", value: message },
        ];
        const response = await Email.sendMailByTemplate(template, email, replaceElements);
        if (response == "Accepted") {
            const enquireStatus = await models.Enquire.create(req.body);

            res.send({ status: true, message: "details sent to your email" });

        } else {
            res.send({ status: true, message: "something wrong.Please try after some time" });
        }
    } catch (error) {
        console.log(error.message);
    }
};




exports.ContactBymail = async (req, res) => {
    try {

        const { name, email, message, template } = req.body;

        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        const replaceElements = [
            { field: "##name##", value: name },
            { field: "##email##", value: email },
            { field: "##message##", value: message },
        ];
        const response = await Email.sendMailByTemplate(template, process.env.MAIL_SENDER_EMAIL, replaceElements);
        if (response == "Accepted") {

            if (template == 'Account delete') {
                req.body.is_requested_for_account_del = true;
            }
            const enquireStatus = await models.Enquire.create(req.body);

            res.send({ status: true, message: "details shared to NPS. They will reaach you soon!" });

        } else {
            res.send({ status: true, message: "something wrong.Please try after some time" });
        }
    } catch (error) {
        console.log(error.message);
    }
};



exports.StudenetEnquire = async (req, res) => {

    try {

        const page = parseInt(req.query.page, 10) || 1;


        const offset = (page - 1) * limit;
        const totalList = await models.Enquire.findAll({ where: { is_active: true } });


        const enquireList = await models.Enquire.findAll({
            where: { is_active: true },
            offset: offset,
            limit: limit,
        });

        res.send({ status: true, data: totalList, enquireList })



    } catch (error) {

    }

};


exports.forgotPassword = async (req, res) => {
    try {
        let otp = '';
        let user = '';
        let displayedContact = '';
        let message = '';
        const data = req.body;
       // await Secure.Decrypt(btoa(req.body.time), req.body.data);
        const { type, identifier, otp_type } = data;
        console.log('req', data);
        
        // Check if user exists in the database
        if (type === 'email') {
        user = await models.User.findOne({
                where: { email: identifier },
            });
        } else if (type === 'mobile') {
            user = await models.User.findOne({
                where: { mobile: identifier },
        });
        }
        
        if (otp_type === 'forgot_password' && !user) {
            return res.send({ 
                status: false, 
                message: `User with this ${type} does not exist!` 
            });
        }
 
        if (type === 'mobile') {
            otp = await Common.genrateOtp1({
                otp_type: otp_type,
                mobile: identifier,
                hash: req.query.smshash,
            });
            displayedContact = identifier.slice(0, 4) + '*'.repeat(identifier.length - 4);
            message = `OTP Shared to mobile  ${displayedContact}`;
        }
        else if (type === 'email') {
            // Only proceed if the user exists for this email
            if (!user) {
                return res.send({ 
                    status: false, 
                    message: `User with email ${identifier} does not exist!` 
                });
            }
            
            otp = await Common.genrateOtpAndSendToMail({
                otp_type: otp_type,
                email: identifier,
                hash: req.query.smshash,
            });
            console.log(otp);
            const notp = otp.toString();
            replaceElements = [
                { field: "##OTP##", value: notp },
            ]
            try {
                await Email.sendMail('send-otp', identifier, replaceElements);
            } catch (err) {
                console.log(err);
                return res.send({
                    status: false,
                    message: "Failed to send OTP email",
                    error: err.message
                });
            }
 
            // Mask the email for security
            const [localPart, domain] = identifier.split('@');
            displayedContact = localPart.slice(0, 3) + '*'.repeat(localPart.length - 3) + '@' + domain;
            message = `OTP Shared to email ${displayedContact}`;
        }
 
        if (otp) {
            res.send({
                status: true,
                showOtp: true,
                otp,
                message: message,
            });
        } else {
            const message = `${displayedContact} not available`;
            res.send({ status: false, message: message });
        }
    } catch (err) {
        console.log(err);
        res.send({ 
            status: false, 
            message: "An error occurred while processing your request", 
            error: err.message 
        });
    }
};
 
exports.resetPassword = async (req, res) => {
    try {
        const time = new Date().getTime();
        // Remove dependency on Secure.Decrypt and directly use the request body
        const data = req.body;
        console.log('Reset password request:', data);
        const { type, identifier, otp_type, newPassword } = data;
        
        // Check if required fields are present
        if (!type || !identifier || !newPassword) {
            return res.status(400).send({ 
                success: false, 
                message: 'Missing required fields (type, identifier, newPassword)', 
                time 
            });
        }
        
        // Find the user
        const user = await models.User.findOne({ 
            where: { [type]: identifier } 
        });
        
        if (!user) {
            return res.status(404).send({
                success: false,
                message: 'User not found',
                time
            });
        }
        
        // Check if new password is the same as old password
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return res.send({ 
                success: false, 
                message: "Oops! Looks like you're reusing your old password. Try something new.",
                time 
            });
        }
        
        // Hash the new password
        const salt = await bcrypt.genSalt(10);
        const passHash = await bcrypt.hash(newPassword, salt);
        
        // Update the user's password
        const updated = await models.User.update(
            { password: passHash }, 
            { where: { [type]: identifier } }
        );
        
        if (updated && updated[0] > 0) {
            return res.send({ 
                success: true, 
                message: 'Password updated successfully!', 
                time 
            });
        } else {
            return res.send({ 
                success: false, 
                message: 'Failed to update password!', 
                time 
            });
        }
    } catch (err) {
        console.log('Error in resetPassword:', err);
        return res.status(500).send({
            success: false,
            message: 'An error occurred while resetting password',
            error: err.message,
            time: new Date().getTime()
        });
    }
};

// New endpoint for resending OTP
exports.resendOtp = async (req, res) => {
    try {
        const data = req.body;
        console.log('Resend OTP request body:', data);
        
        // Check if required fields are present
        if (!data.type || !data.identifier || !data.otp_type) {
            console.log('Missing required fields for OTP resend');
            return res.status(400).send({ 
                success: false, 
                message: 'Missing required fields (type, identifier, otp_type)', 
                time: new Date().getTime()
            });
        }
        
        const time = new Date().getTime();
        let otp;
        
        if (data.type === 'email') {
            console.log(`Resending email OTP for ${data.identifier} with otp_type ${data.otp_type}`);
            
            // Use the new ResendEmailOTP function
            otp = await Common.ResendEmailOTP({
                email: data.identifier,
                otp_type: data.otp_type
            });
            
            if (otp) {
                // Send the OTP via email
                const replaceElements = [
                    { field: "##OTP##", value: otp.toString() },
                ];
                
                try {
                    await Email.sendMail('send-otp', data.identifier, replaceElements);
                    
                    // Mask the email for security
                    const [localPart, domain] = data.identifier.split('@');
                    const displayedContact = localPart.slice(0, 3) + '*'.repeat(localPart.length - 3) + '@' + domain;
                    
                    return res.send({
                        success: true,
                        message: `New OTP sent to ${displayedContact}`,
                        time,
                        // Include otp in development for testing
                        ...(process.env.NODE_ENV === 'development' && { otp })
                    });
                } catch (emailErr) {
                    console.log('Error sending email:', emailErr);
                    return res.status(500).send({
                        success: false,
                        message: 'Failed to send OTP via email',
                        time
                    });
                }
        } else {
                return res.send({
                    success: false,
                    message: 'Failed to generate new OTP',
                    time
                });
            }
        } else if (data.type === 'mobile') {
            // Use existing mobile OTP resend function
            otp = await Common.ResendOTP({
                mobile: data.identifier,
                otp_type: data.otp_type
            });
            
            if (otp) {
                // Mask the mobile number for security
                const displayedContact = data.identifier.slice(0, 4) + '*'.repeat(data.identifier.length - 4);
                
                return res.send({
                    success: true,
                    message: `OTP resent to ${displayedContact}`,
                    time,
                    // Include otp in development for testing
                    ...(process.env.NODE_ENV === 'development' && { otp })
                });
            } else {
                return res.send({
                    success: false,
                    message: 'Failed to resend OTP',
                    time
                });
            }
        } else {
            return res.send({
                success: false,
                message: `Invalid type: ${data.type}. Must be 'email' or 'mobile'`,
                time
            });
        }
    } catch (err) {
        console.log('Error in resendOtp:', err);
        return res.status(500).send({
            success: false,
            message: 'Error processing resend OTP request',
            error: err.message,
            time: new Date().getTime()
        });
    }
};


