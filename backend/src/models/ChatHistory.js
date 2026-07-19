const db = require('../config/db');

const ChatHistory = {
  async create({ paperId, userId, question, answer, sourcesJson }) {
    const [result] = await db.query(
      `INSERT INTO chat_history (paper_id, user_id, question, answer, sources_json) 
       VALUES (?, ?, ?, ?, ?)`,
      [paperId, userId, question, answer, JSON.stringify(sourcesJson)]
    );
    return {
      id: result.insertId,
      paperId,
      userId,
      question,
      answer,
      sourcesJson
    };
  },

  async findByPaperId(paperId, userId) {
    const [rows] = await db.query(
      'SELECT * FROM chat_history WHERE paper_id = ? AND user_id = ? ORDER BY created_at ASC',
      [paperId, userId]
    );
    return rows.map(row => {
      try {
        row.sources_json = JSON.parse(row.sources_json);
      } catch (e) {
        // keep as string
      }
      return row;
    });
  }
};

module.exports = ChatHistory;
