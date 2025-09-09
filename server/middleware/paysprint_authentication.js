const jwt = require('jsonwebtoken');

exports.getToken = async () => {
  const token = jwt.sign({ timestamp: Math.floor(Date.now() / 1000), partnerId: process.env.PARTNER_ID, reqid: Math.round(Math.random() * 1000000000) }, process.env.PAYSPRINT_JWT_KEY);
  return token;
}

