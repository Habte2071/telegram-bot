const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const ReportSvc = require('../services/reportService');
const AbsenceReq = require('../models/absenceRequest');
const User = require('../models/user');
const TelegramSvc = require('../services/telegramService');

router.get('/report/daily', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const html = await ReportSvc.generateDailyReport();
    res.json({ success: true, report: html });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Report failed' });
  }
});

router.get('/report/weekly', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const html = await ReportSvc.generateWeeklyReport();
    res.json({ success: true, report: html });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Report failed' });
  }
});

router.get('/report/monthly', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const html = await ReportSvc.generateMonthlyReport();
    res.json({ success: true, report: html });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Report failed' });
  }
});

router.get('/absence-requests/pending', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const list = await AbsenceReq.getPendingRequests();
    res.json({ success: true, requests: list });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

router.post('/absence-requests/:id/approve', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const reqId = req.params.id;
    await AbsenceReq.updateStatus(reqId, 'approved', req.user.id);
    
    const row = await AbsenceReq.findById(reqId);
    const u = await User.findById(row.user_id);
    
    await TelegramSvc.sendMessage(u.telegram_id, 'Your absence request has been approved ✅');
    res.json({ success: true, message: 'Request approved' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Approval failed' });
  }
});

router.post('/absence-requests/:id/reject', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const reqId = req.params.id;
    await AbsenceReq.updateStatus(reqId, 'rejected', req.user.id);
    
    const row = await AbsenceReq.findById(reqId);
    const u = await User.findById(row.user_id);
    
    await TelegramSvc.sendMessage(u.telegram_id, 'Your absence request has been rejected ❌');
    res.json({ success: true, message: 'Request rejected' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Rejection failed' });
  }
});

module.exports = router;