const models = require('../models');
const axios = require('axios')
 
exports.sendMail = async (template, toEmail, replace) => {
    try {
        const senderName = process.env.MAIL_SENDER_NAME;
        const senderEmail = process.env.MAIL_SENDER_EMAIL;
        const recipientEmail = toEmail
        if (!senderName || !senderEmail || !recipientEmail) {
            return ({ message: "Missing required fields in the request body." });
        }
        // const mailTemplate = await USERDB.query(`SELECT * FROM mail_templates where name = '${template}'`);
          const mailTemplate = await models.email_templates.findOne({
              where: {
                  name: template,
                  is_active: true
              }
          });
        if (mailTemplate) {
            let mailContent = mailTemplate.html_msg;
            if (replace != '') {
                replace.forEach(item => {
                    mailContent = mailContent.replace(new RegExp(item.field, "g"), item.value);
                });
            }
 
            // Define the API request payload
            const data = {
                sender: {
                    name: senderName,
                    email: senderEmail,
                },
                to: [
                    {
                        email: recipientEmail,
                        name: "Recipient",
                    },
                ],
                subject: mailTemplate.subject ,//[0].subject.replace('##SITENAME##', process.env.SITE_NAME),
                htmlContent: mailContent,
            };
            // console.log("data", data)
            const response = await axios.post('https://api.brevo.com/v3/smtp/email', data, {
                headers: {
                    'accept': 'application/json',
                    'api-key': process.env.API_KEY_SENDINBLUE,
                    'content-type': 'application/json',
                },
            });
              console.log("response from mail sender", response.data);
            return ({
                message: "Email sent successfully!",
                response: response.data,
            });
        }
    } catch (error) {
        // Handle the error response
        console.error("Error sending email:", error.response?.data || error.message);
        return ({
            message: "Failed to send email.",
            error: error.response?.data || error.message,
        });
    }
  };
 