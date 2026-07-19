const express = require('express');
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const AnalysisResult = require('../models/AnalysisResult');
const aiServiceClient = require('../services/aiServiceClient');

const router = express.Router();

// POST /analysis/:paperId (runs the analysis)
router.post('/:paperId', auth, async (req, res) => {
  const { paperId } = req.params;

  try {
    // 1. Verify paper ownership
    const paper = await Paper.findById(paperId);
    if (!paper) {
      return res.status(404).json({ message: 'Paper not found.' });
    }
    if (paper.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // 2. Set status to analyzing
    await Paper.updateStatus(paperId, 'analyzing');

    // 3. Call AI service to run CrewAI analysis (asynchronous or synchronous wait)
    // The FastAPI /analyze endpoint runs the crew and returns the final JSON.
    try {
      const report = await aiServiceClient.analyze(paperId);
      
      const overallScore = report.overall_score || 0;
      const noveltyScore = report.novelty_score || 0;
      
      // Calculate individual scores from quality report or parsing, or use defaults
      // (The quality agent outputs a structured markdown quality_report,
      // and we can extract or parse score, or store general scores)
      const similarityScore = report.similarity_score || 0;
      const citationScore = report.citation_score || 0;
      const qualityScore = report.quality_score || 0;

      // Extract title and authors from report if provided, and update papers metadata
      const paperTitle = report.title || paper.filename.replace(/\.[^/.]+$/, "");
      const paperAuthors = report.authors || 'Unknown';
      await Paper.updateMetadata(paperId, { title: paperTitle, authors: paperAuthors });

      // 4. Save analysis result in MySQL
      const result = await AnalysisResult.create({
        paperId,
        overallScore,
        noveltyScore,
        similarityScore,
        citationScore,
        qualityScore,
        reportJson: report
      });

      // 5. Update paper status to completed
      await Paper.updateStatus(paperId, 'completed');

      return res.status(200).json({
        message: 'Analysis completed successfully.',
        result
      });
    } catch (apiError) {
      console.error('AI Service analysis execution failed:', apiError);
      // Update status to failed
      await Paper.updateStatus(paperId, 'failed');
      return res.status(500).json({ message: 'AI Service analysis execution failed.', error: apiError.message });
    }

  } catch (error) {
    console.error('Analysis trigger error:', error);
    return res.status(500).json({ message: 'Server error triggering analysis.' });
  }
});

// GET /analysis/:paperId (fetches stored analysis)
router.get('/:paperId', auth, async (req, res) => {
  const { paperId } = req.params;

  try {
    // Verify paper ownership
    const paper = await Paper.findById(paperId);
    if (!paper) {
      return res.status(404).json({ message: 'Paper not found.' });
    }
    if (paper.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const result = await AnalysisResult.findByPaperId(paperId);
    if (!result) {
      return res.status(404).json({ message: 'No analysis report found for this paper.' });
    }

    return res.json(result);
  } catch (error) {
    console.error('Fetch analysis error:', error);
    return res.status(500).json({ message: 'Server error fetching analysis report.' });
  }
});

module.exports = router;
