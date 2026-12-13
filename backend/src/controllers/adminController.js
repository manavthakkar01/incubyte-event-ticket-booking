const statsService = require('../services/statsService');

const stats = async (req, res) => {
  const result = await statsService.getAdminStats();
  res.status(200).json(result);
};

module.exports = { stats };
