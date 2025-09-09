const express = require('express');
const AccountControllers = require('../controllers/AccountController');
const JWT = require('../middleware/jwt');
const router = express.Router();
router.get('/CheckMobileExist', AccountControllers.CheckMobileExist);
router.get('/GetCurrentDateTime', AccountControllers.GetCurrentDateTime);
router.get('/GenerateORResendOTP/:MobileNumber', AccountControllers.GenerateORResendOTP);
router.get('/register', AccountControllers.Registration);
router.post('/ValidateOtp', AccountControllers.ValidateOtp);
router.post('/register', AccountControllers.Registration);
router.post('/ForgetPassword', AccountControllers.genrateForgotPwd);
router.post('/AdminRegister', AccountControllers.AdminRegister);
router.post('/login', AccountControllers.Login);
router.post('/AdminLogin', AccountControllers.AdminLogin);
router.post('/Account', AccountControllers.AdminLogin);

router.get('/GetDashboard',[JWT.checkJwt], AccountControllers.GetDashboard);
router.get('/GetEducatorList',[JWT.checkJwt], AccountControllers.GetEducatorList);
router.get('/GetStudentProfile',[JWT.checkJwt], AccountControllers.GetStudentProfile);
router.post('/UpdateStudentProfile',[JWT.checkJwt], AccountControllers.UpdateStudentProfile);
router.put('/ChangePassword', [JWT.checkJwt], AccountControllers.ChangePassword);
router.get('/IsValidReferralcode/:ReferralCode', AccountControllers.IsValidReferralCode);
router.get('/GetIsPaidStudent', [JWT.checkJwt], AccountControllers.GetIsPaidStudent);
router.post('/validateToken', [JWT.checkJwt], AccountControllers.validateToken);
// router.get('/GetFeedbackType',[JWT.checkJwt], AccountControllers.GetFeedbackType);
// router.post('/feedbacktype',  AccountControllers.CreateFeedbackType);
// router.get('/feedbackmaster',  AccountControllers.GetAllFeedbackMaster );
// router.post('/AddFeedback', [JWT.checkJwt], AccountControllers.CreateFeedbackMaster );


router.post('/sendMail', AccountControllers.sendmail );
router.post('/contactus', AccountControllers.ContactBymail );
router.get('/StudenetEnquire', AccountControllers.StudenetEnquire);

// Password reset routes
router.post('/sendotp', AccountControllers.forgotPassword);
router.post('/verifyotp', AccountControllers.ValidateOtp);
router.post('/resetpassword', AccountControllers.resetPassword);


module.exports = router;
