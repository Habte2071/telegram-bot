const User = require('../models/user');
const Telegram = require('../services/telegramService');

class AuthController {
  static async startBot(chatId) {
    const user = await User.findByTelegramId(chatId);
    
    const menuKeyboard = {
      keyboard: [
        [{ text: '✅ Check-in' }, { text: '❌ Check-out' }],
        [{ text: '📅 Request Leave' }, { text: '👤 My Profile' }],
        [{ text: '📊 My Attendance' }, { text: '📋 My Requests' }],
        [{ text: '❓ Help' }]
      ],
      resize_keyboard: true,
      one_time_keyboard: false
    };

    await Telegram.sendMessage(
      chatId,
      'Welcome to <b>Anchor Ethiopia Organization</b> Attendance Tracking',
      menuKeyboard
    );
  }

  static async registerUser(chatId, text) {
    const m = text.trim().split(' ');
    if (m.length < 4) {
      return Telegram.sendMessage(
        chatId,
        'Format: <code>/register your_id your name child|employee</code>\nExample: <code>/register Emp001 daniel elias employee</code>'
      );
    }
    
    const [, uid, ...rest] = m;
    const role = rest.pop().toLowerCase();
    const name = rest.join(' ');
    
    if (!['child', 'employee'].includes(role)) {
      return Telegram.sendMessage(chatId, 'Role must be child or employee');
    }
    
    if (await User.findByUniqueId(uid)) {
      return Telegram.sendMessage(chatId, 'ID already taken');
    }
    
    if (await User.findByTelegramId(chatId)) {
      return Telegram.sendMessage(chatId, 'You are already registered');
    }
    
    await User.create({
      telegram_id: chatId,
      name,
      role,
      unique_id: uid
    });
    
    await Telegram.sendMessage(
      chatId,
      '✅ Registration successful! You can now use /checkin and /checkout.'
    );
  }
}

module.exports = AuthController;