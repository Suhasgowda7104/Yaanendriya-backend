const { Settings, FAQS } = require('../models');

// Utility to get the settings record
const getSettingsRow = async () => {
    return await Settings.findOne({ where: { is_Active: true } }); // Fetch the active settings row
};

// Fetch FAQs
exports.getFAQs = async (req, res) => {
    try {
        const faqs = await FAQS.findAll({
            order: [['createdAt', 'DESC']] // Optional: Sort by latest
        });
        res.json(faqs);
    } catch (error) {
        console.error('Error fetching FAQs:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Contact Info (phone, email)
exports.getContactInfo = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({
            phone: settings?.phone,
            email: settings?.email
        });
    } catch (error) {
        console.error('Error fetching contact info:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Contact Address
exports.getContactAddress = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ contact_address: settings?.contact_address });
    } catch (error) {
        console.error('Error fetching contact address:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Privacy Policy
exports.getPrivacyPolicy = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ privacy_policy: settings?.Privacy_policy });
    } catch (error) {
        console.error('Error fetching Privacy Policy:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Returns & Exchange Policy
exports.getReturnsExchange = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ returns_exchange: settings?.Returns_Exchange });
    } catch (error) {
        console.error('Error fetching Returns & Exchange:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Terms & Conditions
exports.getTermsAndConditions = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ terms_and_conditions: settings?.Terms_and_conditions });
    } catch (error) {
        console.error('Error fetching Terms & Conditions:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Company Name
exports.getCompanyName = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ company_name: settings?.company_name });
    } catch (error) {
        console.error('Error fetching company name:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Header Logo
exports.getHeaderLogo = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ header_logo: settings?.header_logo });
    } catch (error) {
        console.error('Error fetching header logo:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Fetch Footer Logo
exports.getFooterLogo = async (req, res) => {
    try {
        const settings = await getSettingsRow();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        res.json({ footer_logo: settings?.footer_logo });
    } catch (error) {
        console.error('Error fetching footer logo:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
