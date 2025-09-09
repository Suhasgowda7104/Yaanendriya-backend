const models = require('../models');
const moment = require("moment");
const axios = require('axios');
//const Common = require('../utils/common')
//const twilio = require('twilio');
const jwt = require("jsonwebtoken");
const qs=require("querystring");

require('dotenv').config();

exports.formatError = (errorReq) => {
    console.log(errorReq);
    let errors = [];
    errorReq?.forEach(error => {
        errors.push({
            field: error.path,
            message: error.message,
            type: error.type
        });
    });
    return errors;
}

exports.genrateOtp = async (req) => {
    try {
        let otp;
        const checkOtp = await models.Otp.findOne({ where: { Otp_Type: 'SignUp', Mobile: req.MobileNumber?.toString(), Is_Validated: false } });
        otp = Math.floor(1000 + Math.random() * 9000);
        otp = otp.toString().length !== 4 ? parseInt(`${otp}0`) : otp;
        if (!checkOtp) {
            await models.Otp.create({
                Otp_Type: 'SignUp',
                Mobile: req.MobileNumber.toString(),
                Otp: otp,    
                Is_Validated: false,
                CreatedAt: new Date(),
                UpdatedAt: new Date(),
            });
        } else {
            const duration = moment.duration(moment().diff(moment(checkOtp.updatedAt)));
            if ((moment(checkOtp.updatedAt).format('YYYY-MM-DD') !== moment().format('YYYY-MM-DD')) || duration.minutes() >= 5) {
                await models.Otp.update(
                    { Otp: checkOtp.Otp, UpdatedAt: new Date() }, 
                    { where: { Id: checkOtp.Id } }
                );
                otp = checkOtp.Otp;
            } else {
                otp = checkOtp.Otp;
            }
        }
        // SMS gateway.

        const smsMsg = `Please don't share the OTP with anyone, Your OTP is: ${otp}. Regards NPS Edge Technologies.`;
       const url = `https://api.textlocal.in/send/?apikey=NTE1MDU1NTI1YTc2NDQ2NTY2NmE3NzZhNmQ0OTY5Njg=&numbers=${req.MobileNumber}&sender=NPSEDG&message=${smsMsg}`;

       // const smsMsg = `Please don't share the OTP with anyone, Your OTP is:${otp}.Regards NPS Edge Technologies.`;
        //const smsMsg = `Please don't share the OTP with anyone, Your OTP is:${otp}. Regards NPS Edge Technologies.`;
       //const url = `https://api.textlocal.in/send/?apikey=NTE1MDU1NTI1YTc2NDQ2NTY2NmE3NzZhNmQ0OTY5Njg=&numbers=${req.MobileNumber}&sender=NPSEDG&message=${smsMsg}`;
       console.log(url);
        
        await axios({ url, method: 'get' });
        return otp;
    } catch (err) {
        return err;
    }
};
exports.ValidateOTP = async (req) => {
    try {
       console.log(req.mobile, req.otp,req.otp_type);
        if (req.mobile && req.otp) {
            //const isAvail = await models.Otp.findOne({ where: { otp_type: req.otp_type, mobile: req.mobile?.toString(), is_validated: false, otp: req.otp } });
            const isAvail = await models.Otp.findOne({ where: { Otp_Type: req.otp_type, Mobile: req.mobile, Is_Validated: false,Otp: req.otp } });
            if (isAvail) {
                await models.Otp.update({ Is_Validated: true }, { where: { Id: isAvail.Id } });
                return true;
            } else {
                return false;
            }
        } else {
            return false;
        }
    } catch (err) {
        return err;
    }
};

exports.ResendOTP = async (req) => {
    try {
        if (req.mobile && req.otp_type) {
            const otp = await models.Otp.findOne({ where: { otp_type: 'SignUp', mobile: req.MobileNumber?.toString(), is_validated: false } });
            return otp.otp;
        } else {
            return false;
        }
    } catch (err) {
        return err;
    }
};


exports.GetReferenceId = async (req) => {
    try {
        return Math.round(Math.random() * 10000000000);
    }
    catch (err) {
        return err;
    }
}



exports.GetTransactionId = async (req) => {
    try {
        return Math.round(Math.random() * 100000000000000000);
    }
    catch (err) {
        return err;
    }
}


exports.getTimestamp = async () => {
    return Math.floor(Date.now() / 100000);
}

exports.generateFourDigitNumber=()=> {
    let number;
    number = Math.floor(1000 + Math.random() * 9000);
    number = number.toString().length !== 4 ? parseInt(`${number}0`) : number;
    return number;
}


exports.generateZoomToken = async() => {
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;
  const accountId = process.env.ZOOM_ACCOUNT_ID; 

  if (!clientId || !clientSecret || !accountId) {
    console.error("❌ Missing Zoom Client ID, Secret, or Account ID. Check your .env file.");
    throw new Error("Missing Zoom credentials.");
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  try {
    const response = await axios.post("https://zoom.us/oauth/token", null, {
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      params: {
        grant_type: "account_credentials",
        account_id: accountId, 
      },
    });

    console.log("Zoom Access Token Generated Successfully:", response.data.access_token);
    return response.data.access_token;
  } catch (error) {
    console.error("Error getting Zoom token:", error.response?.data || error.message);
    throw new Error("Failed to obtain Zoom access token");
  }
};

  
exports.generateZoomPassword=()=> {
    let number;
    number = Math.floor(100000 + Math.random() * 900000);
    number = number.toString().length !== 6 ? parseInt(`${number}0`) : number;
    return number;
}

exports.authorizationUrl = () => {
    return `https://zoom.us/oauth/authorize?response_type=code&client_id=${process.env.apiKey}&redirect_uri=${process.env.redirect_uri}`;
  };

exports.generateInvoiceNumber = async () => {
    // Use sequelize transaction to ensure database consistency
    const transaction = await models.sequelize.transaction();
    
    try {
        const currentYear = new Date().getFullYear().toString();
        let invoiceNo = "";
        
        // Find the invoice master record for current year with row locking to prevent race conditions
        let invoice = await models.InvoiceMaster.findOne({ 
            where: { year: currentYear },
            lock: transaction.LOCK.UPDATE,
            transaction
        });
        
        if (!invoice) {
            // Create new record for current year if not exists
            invoice = await models.InvoiceMaster.create(
                {
                    year: currentYear,
                    invoiceNumber: 1
                },
                { transaction }
            );
            invoiceNo = `INV${currentYear}${invoice.invoiceNumber.toString().padStart(6, '0')}`;
        } else {
            // Format invoice number with year and padded number for better sorting and readability
            // Example: INV2023000001, INV2023000002, etc.
            invoiceNo = `INV${currentYear}${invoice.invoiceNumber.toString().padStart(6, '0')}`;
            
            // Increment the counter for next use
            const updatedNo = invoice.invoiceNumber + 1;
            await models.InvoiceMaster.update(
                { invoiceNumber: updatedNo },
                { 
                    where: { id: invoice.id },
                    transaction
                }
            );
        }
        
        // Commit the transaction if everything was successful
        await transaction.commit();
        
        return invoiceNo;
    } catch (error) {
        // Rollback the transaction if anything goes wrong
        await transaction.rollback();
        console.error("Error generating invoice number:", error);
        throw new Error("Failed to generate invoice number: " + error.message);
    }
};



exports.genrateOtp1 = async (req) => {
    try {
      let otp;
      const checkOtp = await models.otp.findOne({ where: { otp_type: req.otp_type, mobile: req.mobile, is_validated: false } });
      //otp = Number(Math.random().toString().substr(3, 4));
      otp = Math.floor(100000 + Math.random() * 900000);  // Generate a 6-digit OTP
otp = otp.toString().length !== 6 ? parseInt(`${otp}`) : otp;  // Ensure it's exactly 6 digits
      if (!checkOtp) {
        req.otp = otp;
        await models.otp.create(req);
      }
   
      else {
        const duration = moment.duration(moment().diff(moment(checkOtp.updatedAt)));
        if ((moment(checkOtp.updatedAt).format('YYYY-MM-DD') !== moment().format('YYYY-MM-DD')) || duration.minutes() >= 5) {
          await models.otp.update({ otp }, { where: { id: checkOtp.id } });
        } else {
          otp = checkOtp.otp;
        }
      }
   
      // SMS gateway.
      // const smsMsg = `${otp} is the OTP to verify your mobile number with DhanPe. OTP is valid for 2 mins only. Do not share with anyone. Regards SHLR`;
      const smsMsg = `<%23> ${otp} is your OTP to login into yaanendriya Ecommerce. Do not share with anyone. Regards Yaanendriya. ${req.hash || process.env.SMS_HASH}`;
      const url = `https://api.textlocal.in/send/?apikey=NmQ0ZDUyNDgzNDc2NGU0OTM5NmE1NjUxMzM0YjcxNTE=&numbers=${req.mobile}&sender=SHLRTR&message=${smsMsg}`;
      console.log(url);
      await axios({ url, method: 'get' });
      return otp;
    } catch (err) {
      return err;
    }
  };
  exports.ValidateOTP = async (req) => {
    try {
      if (req.mobile && req.otp_type && req.otp) {
        const isAvail = await models.otp.findOne({ where: { otp_type: req.otp_type, mobile: req.mobile?.toString(), is_validated: false, otp: req.otp } });
        if (isAvail) {
          await models.otp.update({ is_validated: true }, { where: { id: isAvail.id } });
          return true;
        } else {
          return false;
        }
      } else {
        return false;
      }
    } catch (err) {
      return err;
    }
  };
   
  exports.ResendOTP = async (req) => {
    try {
      if (req.mobile && req.otp_type) {
        const otp = await models.otp.findOne({ where: { otp_type: req.otp_type, mobile: req.mobile?.toString(), is_validated: false } });
        return otp.otp;
      } else {
        return false;
      }
    } catch (err) {
      return err;
    }
  };
   
  exports.genrateOtpAndSendToMail = async (req) => {
    try {
      let otp;
      const checkOtp = await models.otp.findOne({
        where: { otp_type: req.otp_type, email: req.email, is_validated: false },
      });
      console.log("checkOtp", checkOtp)
      //otp = Number(Math.random().toString().substr(3, 4));
      otp = Math.floor(100000 + Math.random() * 900000);  // Generate a 6-digit OTP
otp = otp.toString().length !== 6 ? parseInt(`${otp}`) : otp;  // Ensure it's exactly 6 digits
      if (!checkOtp) {
        req.otp = otp;
        await models.otp.create(req);
      } else {
        const duration = moment.duration(
          moment().diff(moment(checkOtp.updatedAt))
        );
        if (
          moment(checkOtp.updatedAt).format("YYYY-MM-DD") !==
          moment().format("YYYY-MM-DD") ||
          duration.minutes() >= 1
        ) {
          await models.otp.update({ otp }, { where: { id: checkOtp.id } });
        } else {
          otp = checkOtp.otp;
        }
      }
      return otp;
    } catch (err) {
      console.log(err)
      return err;
    }
  };
   
  exports.ValidateEmailOTP = async (req) => {
    try {
        console.log(req);
        if (req.email && req.otp_type && req.token) {
            const isAvail = await models.otp.findOne({
                where: {
                    otp_type: req.otp_type,
                    email: req.email?.toString(),
                    is_validated: false,
                    otp: req.token
                },
                order: [['createdAt', 'DESC']]
            });

            if (isAvail) {
                // Check if the OTP was created within the last 1 minute
                const duration = moment.duration(moment().diff(moment(isAvail.createdAt)));
                if (duration.minutes() < 1) {
                    // If it's within 1 minute, validate the OTP
                    await models.otp.update({ is_validated: true }, { where: { id: isAvail.id } });
                    return true;
                } else {
                    // OTP is expired
                    return false;
                }
            } else {
                // OTP not found or already validated
                return false;
            }
        } else {
            return false;
        }
    } catch (err) {
        return err;
    }
};