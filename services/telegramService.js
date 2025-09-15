const axios = require('axios');
require('dotenv').config();

const TOKEN = process.env.BOT_TOKEN;
const BASE_URL = `https://api.telegram.org/bot${TOKEN}`;

class TelegramService {
  static async sendMessage(chatId, text, extra = {}) {
    try {
      await axios.post(`${BASE_URL}/sendMessage`, {
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        ...extra
      });
    } catch (error) {
      console.error('Telegram API error:', error.response?.data || error.message);
    }
  }
}

module.exports = TelegramService;