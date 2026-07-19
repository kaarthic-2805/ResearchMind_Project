const db = require('../config/db');

const AnalysisResult = {
  async create({
    paperId,
    overallScore,
    noveltyScore,
    similarityScore,
    citationScore,
    qualityScore,
    reportJson
  }) {
    const [result] = await db.query(
      `INSERT INTO analysis_results 
       (paper_id, overall_score, novelty_score, similarity_score, citation_score, quality_score, report_json) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        paperId,
        overallScore,
        noveltyScore,
        similarityScore,
        citationScore,
        qualityScore,
        JSON.stringify(reportJson)
      ]
    );
    return {
      id: result.insertId,
      paperId,
      overallScore,
      noveltyScore,
      similarityScore,
      citationScore,
      qualityScore,
      reportJson
    };
  },

  async findByPaperId(paperId) {
    const [rows] = await db.query('SELECT * FROM analysis_results WHERE paper_id = ? ORDER BY created_at DESC', [paperId]);
    if (!rows[0]) return null;
    
    // Parse the report_json string back to object
    const row = rows[0];
    try {
      row.report_json = JSON.parse(row.report_json);
    } catch (e) {
      // keep as string if parse fails
    }
    return row;
  }
};

module.exports = AnalysisResult;
