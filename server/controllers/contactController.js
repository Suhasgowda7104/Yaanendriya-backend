const { Contact } = require('../models');
const { sendMail } = require('../utils/email');  // assuming email.js contains the sendMail function

exports.submitContactForm = async (req, res) => {
  try {
    const { firstName, lastName, email, subject, message } = req.body.data;

    if (!firstName || !lastName || !email || !subject || !message) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    // Save the form data to the database
    const newContact = await Contact.create({
      firstName,
      lastName,
      email,
      subject,
      message,
    });

    // Email the contact details to the company
    const companyEmail = process.env.COMPANY_EMAIL;  // Company email stored in .env

    // Send the email to the company
    await sendMail('contact_form_template', companyEmail, [
      { field: '##FIRSTNAME##', value: firstName },
      { field: '##LASTNAME##', value: lastName },
      { field: '##EMAIL##', value: email },
      { field: '##SUBJECT##', value: subject },
      { field: '##MESSAGE##', value: message }
    ]);

    // Send email to the user (optional)
    await sendMail('contact_form_acknowledgment', email, [
      { field: '##FIRSTNAME##', value: firstName },
      { field: '##LASTNAME##', value: lastName },
      { field: '##SUBJECT##', value: subject }
    ]);

    res.status(201).json({ message: 'Message sent successfully!', data: newContact });

  } catch (error) {
    console.error('Error saving contact form:', error);
    res.status(500).json({ message: 'Failed to send message. Please try again later.', error });
  }
};
