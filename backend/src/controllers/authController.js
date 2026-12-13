const authService = require('../services/authService');
const { toUserDTO } = require('../utils/serializers');

const register = async (req, res) => {
  const session = await authService.register(req.body);
  res.status(201).json(session);
};

const login = async (req, res) => {
  const session = await authService.login(req.body);
  res.status(200).json(session);
};

const me = async (req, res) => {
  res.status(200).json({ user: toUserDTO(req.user) });
};

module.exports = { register, login, me };
