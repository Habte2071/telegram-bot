const express = require('express');
const router = express.Router();
const User = require('../models/user');

router.post('/register', async (req, res) => {
  try {
    const { telegramId, name, role, uniqueId, phone, email, emergencyContact } = req.body;
    
    if (await User.findByTelegramId(telegramId)) {
      return res.status(400).json({ error: 'User already registered' });
    }
    
    if (await User.findByUniqueId(uniqueId)) {
      return res.status(400).json({ error: 'Unique ID already taken' });
    }
    
    const id = await User.create({
      telegram_id: telegramId,
      name,
      role,
      unique_id: uniqueId,
      phone: phone || null,
      email: email || null,
      emergency_contact_name: emergencyContact?.name || null,
      emergency_contact_phone: emergencyContact?.phone || null,
      emergency_contact_relationship: emergencyContact?.relationship || null
    });
    
    res.json({ success: true, userId: id, message: 'Registration successful' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.get('/profile', async (req, res) => {
  try {
    const user = await User.findByTelegramId(req.query.telegramId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json({ success: true, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

router.put('/profile', async (req, res) => {
  try {
    const { telegramId, ...data } = req.body;
    await User.update(telegramId, data);
    res.json({ success: true, message: 'Profile updated' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Update failed' });
  }
});

module.exports = router;