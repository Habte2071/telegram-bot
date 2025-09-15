const pool = require('../config/database');

class Attendance {
  static async findByUserAndDate(userId, date) {
    const [r] = await pool.execute(
      'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
      [userId, date]
    );
    return r[0];
  }

  static async create({ user_id, date, check_in_time, check_in_location, status = 'present' }) {
    const [res] = await pool.execute(
      `INSERT INTO attendance (user_id, date, check_in_time, check_in_location, status)
       VALUES (?, ?, ?, ?, ?)`,
      [user_id, date, check_in_time, check_in_location, status]
    );
    return res.insertId;
  }

  static async updateCheckIn(id, time, loc) {
    await pool.execute(
      `UPDATE attendance
       SET check_in_time = ?, check_in_location = ?, status = 'present'
       WHERE id = ?`,
      [time, loc, id]
    );
  }

  static async updateCheckOut(id, time, loc) {
    await pool.execute(
      `UPDATE attendance
       SET check_out_time = ?, check_out_location = ?, status = 'present'
       WHERE id = ?`,
      [time, loc, id]
    );
  }

  static async getUserAttendance(userId, startDate, endDate) {
    const [rows] = await pool.execute(
      `SELECT * FROM attendance
       WHERE user_id = ? AND date BETWEEN ? AND ?
       ORDER BY date DESC`,
      [userId, startDate, endDate]
    );
    return rows;
  }

  static async getDailyAttendance(date) {
    const [rows] = await pool.execute(
      `SELECT u.name, u.unique_id, u.role, a.*
       FROM attendance a
       JOIN users u ON u.id = a.user_id
       WHERE a.date = ?
       ORDER BY u.role, u.name`,
      [date]
    );
    return rows;
  }
}

module.exports = Attendance;