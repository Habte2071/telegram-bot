const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Attendance = require('../models/attendance');
const moment = require('moment-timezone');
const TZ = process.env.TIMEZONE || 'Africa/Lagos';

router.post('/checkin', auth, async (req, res) => {
  try {
    const user = req.user;
    const today = moment().tz(TZ).format('YYYY-MM-DD');
    
    let att = await Attendance.findByUserAndDate(user.id, today);
    if (att && att.check_in_time) return res.status(400).json({ error: 'Already checked-in' });
    
    if (!att) {
      await Attendance.create({
        user_id: user.id,
        date: today,
        check_in_time: new Date(),
        check_in_location: 'Web API',
        status: 'present'
      });
    } else {
      await Attendance.updateCheckIn(att.id, new Date(), 'Web API');
    }
    
    res.json({ success: true, message: 'Checked-in' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Check-in failed' });
  }
});

router.post('/checkout', auth, async (req, res) => {
  try {
    const user = req.user;
    const today = moment().tz(TZ).format('YYYY-MM-DD');
    const att = await Attendance.findByUserAndDate(user.id, today);
    
    if (!att || !att.check_in_time) return res.status(400).json({ error: 'Check-in first' });
    if (att.check_out_time) return res.status(400).json({ error: 'Already checked-out' });
    
    await Attendance.updateCheckOut(att.id, new Date(), 'Web API');
    res.json({ success: true, message: 'Checked-out' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Check-out failed' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const user = req.user;
    const start = req.query.startDate || moment().tz(TZ).startOf('month').format('YYYY-MM-DD');
    const end = req.query.endDate || moment().tz(TZ).endOf('month').format('YYYY-MM-DD');
    
    const rows = await Attendance.getUserAttendance(user.id, start, end);
    res.json({ success: true, attendance: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

module.exports = router;