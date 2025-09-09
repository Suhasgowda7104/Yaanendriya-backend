const models = require('../models');

exports.getSupportPartner = async (req, res) => {
  try {
    // Fetch partners from the database including the external URL
    const supportPartners = await models.Partner.findAll({
      attributes: ["id", "name", "imageUrl", "externalUrl"], // Add externalUrl field
      where: { isActive: true } 
    });
    
    // Format response to match expected JSON structure
    const formattedPartners = supportPartners.map(partner => ({
      id: partner.id,
      name: partner.name,
      imageurl: partner.imageUrl, // Ensure field names match frontend expectations
      external_url: partner.externalUrl // Include external URL field
    }));
    
    console.log("Total Supported Partners:", supportPartners.length);
    return res.json({ status: true, data: formattedPartners });

  } catch (error) {
    console.error("Error fetching Supported partners:", error.message);
    return res.status(500).json({ status: false, message: "Failed to fetch Supported partners" });
  }
};
