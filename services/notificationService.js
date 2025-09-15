const User = require('../models/user');
const Attendance = require('../models/attendance');
const Telegram = require('./telegramService');
const moment = require('moment-timezone');

const TZ = process.env.TIMEZONE || 'Africa/Lagos';

exports.sendCheckinReminders = async () => {
  const today = moment().tz(TZ).format('YYYY-MM-DD');
  const users = await User.getAllActive();
  
  for (const u of users) {
    const att = await Attendance.findByUserAndDate(u.id, today);
    if (!att) await Telegram.sendMessage(u.telegram_id, '⏰ Reminder: please check-in today.');
  }
};

exports.sendCheckoutReminders = async () => {
  const today = moment().tz(TZ).format('YYYY-MM-DD');
  const users = await User.getAllActive();
  
  for (const u of users) {
    const att = await Attendance.findByUserAndDate(u.id, today);
    if (att && att.check_in_time && !att.check_out_time) {
      await Telegram.sendMessage(u.telegram_id, '⏰ Reminder: please check-out before leaving.');
    }
  }
};

exports.sendLowAttendanceAlerts = async () => {
  // Placeholder - compute weekly rate < 80% and notify admins
  console.log('Low attendance alerts would be sent here');
};