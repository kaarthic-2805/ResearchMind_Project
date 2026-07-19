const db = require('../config/db');

const Paper = {
  async create({ id, userId, filename }) {
    await db.query(
      'INSERT INTO papers (id, user_id, filename, status) VALUES (?, ?, ?, ?)',
      [id, userId, filename, 'ingested']
    );
    return { id, userId, filename, status: 'ingested' };
  },

  async findById(id) {
    const [rows] = await db.query('SELECT * FROM papers WHERE id = ?', [id]);
    return rows[0];
  },

  async findByUserId(userId) {
    const [rows] = await db.query('SELECT * FROM papers WHERE user_id = ? ORDER BY upload_date DESC', [userId]);
    return rows;
  },

  async updateStatus(id, status) {
    await db.query('UPDATE papers SET status = ? WHERE id = ?', [status, id]);
  },

  async updateMetadata(id, { title, authors }) {
    await db.query(
      'UPDATE papers SET title = ?, authors = ? WHERE id = ?',
      [title, authors, id]
    );
  },

  async delete(id) {
    await db.query('DELETE FROM papers WHERE id = ?', [id]);
  }
};

module.exports = Paper;
