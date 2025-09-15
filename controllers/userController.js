const User = require('../models/user');
const Attendance = require('../models/attendance');
const AbsenceRequest = require('../models/absenceRequest');
const Telegram = require('../services/telegramService');
const moment = require('moment-timezone');
const TZ = process.env.TIMEZONE || 'Africa/Lagos';

class UserController {
  static async viewProfile(chatId) {
    const u = await User.findByTelegramId(chatId);
    if (!u) return Telegram.sendMessage(chatId, 'Register first.');
    
    let m = `<b>Profile</b>\nName: ${u.name}\nUnique ID: ${u.unique_id}\nRole: ${u.role}\n`;
    m += `Phone: ${u.phone || '–'}\nEmail: ${u.email || '–'}\n`;
    m += `Emergency: ${u.emergency_contact_name || '–'} (${u.emergency_contact_relationship || '–'}) ${u.emergency_contact_phone || ''}`;
    
    await Telegram.sendMessage(chatId, m);
  }

  static async viewAttendance(chatId, text) {
    const u = await User.findByTelegramId(chatId);
    if (!u) return Telegram.sendMessage(chatId, 'Register first.');
    
    const period = (text.replace('/attendance', '').trim() || 'month').toLowerCase();
    let start, end, title;
    const mo = moment().tz(TZ);
    
    switch (period) {
      case 'week':
        start = mo.clone().startOf('week').format('YYYY-MM-DD');
        end = mo.clone().endOf('week').format('YYYY-MM-DD');
        title = 'This week';
        break;
      default:
        start = mo.clone().startOf('month').format('YYYY-MM-DD');
        end = mo.clone().endOf('month').format('YYYY-MM-DD');
        title = mo.format('MMMM YYYY');
    }
    
    const rows = await Attendance.getUserAttendance(u.id, start, end);
    let msg = `<b>Attendance – ${title}</b>\n\n`;
    
    if (!rows.length) {
      msg += 'No records.';
    } else {
      let p = 0;
      rows.forEach(r => {
        const d = moment(r.date).format('DD MMM');
        if (r.status === 'present') {
          p++;
          msg += `✅ ${d}`;
        } else {
          msg += `❌ ${d}`;
        }
        
        if (r.check_in_time) msg += `  In: ${moment(r.check_in_time).format('HH:mm')}`;
        if (r.check_out_time) msg += `  Out: ${moment(r.check_out_time).format('HH:mm')}`;
        msg += '\n';
      });
      
      msg += `\nPresent: ${p}/${rows.length}`;
    }
    
    await Telegram.sendMessage(chatId, msg);
  }

  static async viewAbsenceRequests(chatId) {
    const u = await User.findByTelegramId(chatId);
    if (!u) return Telegram.sendMessage(chatId, 'Register first.');
    
    const list = await AbsenceRequest.getUserRequests(u.id);
    let msg = '<b>Your absence requests</b>\n\n';
    
    if (!list.length) {
      msg += 'None.';
    } else {
      list.forEach(r => {
        msg += `#${r.id}  ${r.start_date} → ${r.end_date}  <b>${r.status}</b>\nReason: ${r.reason}\n\n`;
      });
    }
    
    await Telegram.sendMessage(chatId, msg);
  }
}

module.exports = UserController;