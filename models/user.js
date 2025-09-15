const pool = require('../config/database');

class User {
  static async findByTelegramId(id) {
    const [r] = await pool.execute('SELECT * FROM users WHERE telegram_id = ?', [id]);
    return r[0];
  }

  static async findByUniqueId(uid) {
    const [r] = await pool.execute('SELECT * FROM users WHERE unique_id = ?', [uid]);
    return r[0];
  }

  static async findById(id) {
    const [r] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
    return r[0];
  }

  static async create({ telegram_id, name, role, unique_id, phone, email }) {
    const [res] = await pool.execute(
      `INSERT INTO users (telegram_id, name, role, unique_id, phone, email)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [telegram_id, name, role, unique_id, phone || null, email || null]
    );
    return res.insertId;
  }

  static async update(telegramId, data) {
    const sets = [];
    const vals = [];
    
    for (const [k, v] of Object.entries(data)) {
      sets.push(`${k} = ?`);
      vals.push(v);
    }
    
    vals.push(telegramId);
    await pool.execute(`UPDATE users SET ${sets.join(', ')} WHERE telegram_id = ?`, vals);
  }

  static async getAllAdmins() {
    const [rows] = await pool.execute(`SELECT * FROM users WHERE role = 'admin'`);
    return rows;
  }

  static async getAllActive() {
    const [rows] = await pool.execute(`SELECT * FROM users WHERE is_active = TRUE`);
    return rows;
  }

  static async getAll() {
    const [rows] = await pool.execute(`SELECT * FROM users ORDER BY id DESC`);
    return rows;
  }

  static async deactivate(userId) {
    await pool.execute('UPDATE users SET is_active = FALSE WHERE id = ?', [userId]);
  }
}

module.exports = User;