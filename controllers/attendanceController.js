const User = require('../models/user');
const Attendance = require('../models/attendance');
const AbsenceRequest = require('../models/absenceRequest');
const Telegram = require('../services/telegramService');
const moment = require('moment-timezone');
const TZ = process.env.TIMEZONE || 'Africa/Lagos';

class AttendanceController {
  static async checkIn(chatId) {
    const user = await User.findByTelegramId(chatId);
    if (!user) return Telegram.sendMessage(chatId, 'Please register first.');
    
    const today = moment().tz(TZ).format('YYYY-MM-DD');
    const att = await Attendance.findByUserAndDate(user.id, today);
    
    if (att && att.check_in_time) return Telegram.sendMessage(chatId, 'Already checked-in today.');
    
    if (!att) {
      await Attendance.create({
        user_id: user.id,
        date: today,
        check_in_time: new Date(),
        check_in_location: 'NGO Premises',
        status: 'present'
      });
    } else {
      await Attendance.updateCheckIn(att.id, new Date(), 'NGO Premises');
    }
    
    await Telegram.sendMessage(chatId, '✅ Checked-in');
  }

  static async checkOut(chatId) {
    const user = await User.findByTelegramId(chatId);
    if (!user) return Telegram.sendMessage(chatId, 'Please register first.');
    
    const today = moment().tz(TZ).format('YYYY-MM-DD');
    const att = await Attendance.findByUserAndDate(user.id, today);
    
    if (!att || !att.check_in_time) return Telegram.sendMessage(chatId, 'Check-in first.');
    if (att.check_out_time) return Telegram.sendMessage(chatId, 'Already checked-out.');
    
    await Attendance.updateCheckOut(att.id, new Date(), 'NGO Premises');
    await Telegram.sendMessage(chatId, '✅ Checked-out');
  }

  static async requestAbsence(chatId, text) {
    const user = await User.findByTelegramId(chatId);
    if (!user) return Telegram.sendMessage(chatId, 'Please register first.');
    
    const reason = text.replace('/requestabsence', '').trim();
    if (!reason) return Telegram.sendMessage(chatId, 'Usage: /requestabsence <reason>');
    
    const today = moment().tz(TZ).format('YYYY-MM-DD');
    const id = await AbsenceRequest.create({
      user_id: user.id,
      start_date: today,
      end_date: today,
      reason
    });
    
    const admins = await User.getAllAdmins();
    for (const a of admins) {
      await Telegram.sendMessage(a.telegram_id,
        `New absence request #${id} from ${user.name} (${user.unique_id})\n` +
        `Reason: ${reason}\n` +
        `Date: ${today}\n` +
        `/approve_${id}  /reject_${id}`
      );
    }
    
    await Telegram.sendMessage(chatId, 'Request submitted and pending approval.');
  }
}

module.exports = AttendanceController;