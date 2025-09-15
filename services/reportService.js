const Attendance = require('../models/attendance');
const User = require('../models/user');
const moment = require('moment-timezone');
const TZ = process.env.TIMEZONE || 'Africa/Lagos';

exports.generateDailyReport = async () => {
  const today = moment().tz(TZ).format('YYYY-MM-DD');
  const rows = await Attendance.getDailyAttendance(today);
  
  let out = `<b>Daily Attendance – ${today}</b>\n\n`;
  if (!rows.length) return out + 'No records yet.';
  
  rows.forEach(r => {
    out += `${r.unique_id} ${r.name} (${r.role}) – `;
    out += r.check_in_time ? '✅ Present' : '❌ Absent';
    out += '\n';
  });
  
  return out;
};

exports.generateWeeklyReport = async () => {
  const start = moment().tz(TZ).startOf('week').format('YYYY-MM-DD');
  const end = moment().tz(TZ).endOf('week').format('YYYY-MM-DD');
  const users = await User.getAllActive();
  
  let out = `<b>Weekly Attendance</b>  (${start} → ${end})\n\n`;
  for (const u of users) {
    const rows = await Attendance.getUserAttendance(u.id, start, end);
    const present = rows.filter(r => r.status === 'present').length;
    out += `${u.name} (${u.unique_id}):  ${present}/5 days\n`;
  }
  
  return out;
};

exports.generateMonthlyReport = async () => {
  const start = moment().tz(TZ).startOf('month').format('YYYY-MM-DD');
  const end = moment().tz(TZ).endOf('month').format('YYYY-MM-DD');
  const users = await User.getAllActive();
  const working = exports.getWorkingDays(start, end);
  
  let out = `<b>Monthly Attendance</b>  (${moment(start).format('MMMM YYYY')})\n\n`;
  for (const u of users) {
    const rows = await Attendance.getUserAttendance(u.id, start, end);
    const present = rows.filter(r => r.status === 'present').length;
    const pct = working ? Math.round((present / working) * 100) : 0;
    
    out += `${u.name} (${u.unique_id}):  ${present}/${working} days  (${pct}%)\n`;
  }
  
  return out;
};

exports.getWorkingDays = (start, end) => {
  let cur = moment(start);
  let cnt = 0;
  
  while (cur <= moment(end)) {
    if (cur.isoWeekday() <= 5) cnt++;
    cur.add(1, 'day');
  }
  
  return cnt;
};