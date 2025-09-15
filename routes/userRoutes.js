const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const AbsenceRequest = require('../models/absenceRequest');

router.get('/absence-requests', auth, async (req, res) => {
  try {
    const rows = await AbsenceRequest.getUserRequests(req.user.id);
    res.json({ success: true, requests: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

module.exports = router;