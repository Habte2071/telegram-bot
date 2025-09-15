const pool = require('../config/database');

class AbsenceRequest {
  static async create({ user_id, start_date, end_date, reason }) {
    const [res] = await pool.execute(
      `INSERT INTO absence_requests (user_id, start_date, end_date, reason)
       VALUES (?, ?, ?, ?)`,
      [user_id, start_date, end_date, reason]
    );
    return res.insertId;
  }

  static async findById(id) {
    const [r] = await pool.execute('SELECT * FROM absence_requests WHERE id = ?', [id]);
    return r[0];
  }

  static async updateStatus(id, status, reviewedBy) {
    await pool.execute(
      `UPDATE absence_requests
       SET status = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [status, reviewedBy, id]
    );
  }

  static async getPendingRequests() {
    const [rows] = await pool.execute(
      `SELECT ar.*, u.name, u.unique_id
       FROM absence_requests ar
       JOIN users u ON u.id = ar.user_id
       WHERE ar.status = 'pending'
       ORDER BY ar.created_at DESC`
    );
    return rows;
  }

  static async getUserRequests(userId) {
    const [rows] = await pool.execute(
      `SELECT * FROM absence_requests
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows;
  }
}

module.exports = AbsenceRequest;