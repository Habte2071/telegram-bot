const User = require('../models/user');

module.exports = async (req, res, next) => {
  const chatId = req.body.message?.chat.id;
  if (!chatId) return res.status(401).json({ error: 'No chat' });
  
  const user = await User.findByTelegramId(chatId);
  if (!user) return res.status(401).json({ error: 'Not registered' });
  
  req.user = user;
  next();
};