const express = require('express');
const PDFDocument = require('pdfkit');
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const AnalysisResult = require('../models/AnalysisResult');

const router = express.Router();

// GET /api/reports/:paperId/download
router.get('/:paperId/download', auth, async (req, res) => {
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

    // 2. Fetch analysis report
    const result = await AnalysisResult.findByPaperId(paperId);
    if (!result) {
      return res.status(404).json({ message: 'No analysis report found for this paper.' });
    }

    const report = result.report_json;

    // 3. Create PDF Document
    const doc = new PDFDocument({ margin: 50, bufferPages: true });

    // Set headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ResearchMind-Report-${paperId}.pdf"`);

    doc.pipe(res);

    // Color Palette
    const primaryColor = '#1e3a8a';   // Deep navy blue
    const secondaryColor = '#0f172a'; // Dark slate
    const textColor = '#334155';      // Charcoal text
    const lightBorder = '#e2e8f0';    // Light slate border

    // Title Block
    doc.fillColor(primaryColor).fontSize(22).font('Helvetica-Bold').text('ResearchMind Analysis Report', { align: 'center' });
    doc.moveDown(0.5);

    // Divider Line
    doc.strokeColor(lightBorder).lineWidth(1).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
    doc.moveDown(0.8);

    // Metadata
    doc.fillColor(secondaryColor).fontSize(10).font('Helvetica-Bold').text('Paper Details:', { underline: true });
    doc.fillColor(textColor).font('Helvetica').fontSize(10);
    doc.text(`Filename: ${paper.filename}`);
    doc.text(`Extracted Title: ${report.title || paper.title || 'N/A'}`);
    doc.text(`Authors: ${report.authors || paper.authors || 'N/A'}`);
    doc.text(`Date of Analysis: ${new Date(result.created_at).toLocaleString()}`);
    doc.moveDown(0.5);
    
    // Scores
    doc.fillColor(secondaryColor).font('Helvetica-Bold').text('Scores:', { underline: true });
    doc.fillColor(textColor).font('Helvetica');
    doc.text(`Overall Score: ${report.overall_score || result.overall_score || 0}/100`);
    doc.text(`Novelty Score: ${report.novelty_score || result.novelty_score || 0}/100`);
    doc.text(`Similarity Score: ${result.similarity_score || 0}/100`);
    doc.text(`Citation Score: ${result.citation_score || 0}/100`);
    doc.text(`Quality Score: ${result.quality_score || 0}/100`);
    doc.moveDown(1.2);

    // Divider
    doc.strokeColor(lightBorder).lineWidth(1).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
    doc.moveDown(1);

    // Helper for structured sections
    const renderSection = (title, contentText) => {
      // Check if we need to add a new page (rough height calculation)
      if (doc.y > 650) {
        doc.addPage();
      }
      doc.fillColor(primaryColor).fontSize(14).font('Helvetica-Bold').text(title);
      doc.moveDown(0.4);
      doc.fillColor(textColor).fontSize(10).font('Helvetica').text(contentText || 'No analysis data provided.', {
        align: 'justify',
        lineGap: 3
      });
      doc.moveDown(1.5);
    };

    // Executive Summary
    renderSection('1. Executive Summary', report.executive_summary);

    // Quality Report
    renderSection('2. Research Quality Evaluation', report.quality_report);

    // Similarity Report
    renderSection('3. Semantic Similarity Analysis', report.similarity_report);

    // Citation Analysis
    renderSection('4. Citation and References Analysis', report.citation_analysis);

    // Recommendations (bullet points)
    if (doc.y > 600) doc.addPage();
    doc.fillColor(primaryColor).fontSize(14).font('Helvetica-Bold').text('5. Actionable Recommendations');
    doc.moveDown(0.4);
    if (report.recommendations && report.recommendations.length > 0) {
      report.recommendations.forEach(rec => {
        doc.fillColor(textColor).fontSize(10).font('Helvetica').text(`• ${rec}`, {
          indent: 15,
          lineGap: 2
        });
      });
    } else {
      doc.fillColor(textColor).fontSize(10).font('Helvetica').text('No recommendations provided.');
    }
    doc.moveDown(1.5);

    // Evidence Panels
    if (doc.y > 600) doc.addPage();
    doc.fillColor(primaryColor).fontSize(14).font('Helvetica-Bold').text('6. Supporting Evidence');
    doc.moveDown(0.4);
    if (report.evidence && report.evidence.length > 0) {
      report.evidence.forEach((ev, index) => {
        if (doc.y > 650) doc.addPage();
        doc.fillColor(secondaryColor).fontSize(10).font('Helvetica-Bold').text(`Evidence Block #${index + 1}`);
        doc.fillColor(textColor).fontSize(10).font('Helvetica');
        doc.text(`Source Paper: ${ev.matched_paper}`);
        doc.text(`Location: Page/Section: ${ev.page_number}`);
        doc.fillColor(textColor).fontSize(10).font('Helvetica-Oblique').text(`"${ev.matching_text.trim()}"`, {
          indent: 15,
          lineGap: 2
        });
        doc.fillColor(textColor).fontSize(9).font('Helvetica').text(`Confidence: ${ev.confidence}% | Reason: ${ev.reason}`);
        doc.moveDown(0.8);
      });
    } else {
      doc.fillColor(textColor).fontSize(10).font('Helvetica').text('No supporting evidence blocks returned.');
    }

    // Header/Footer page numbers
    let pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      
      // Header
      doc.fillColor('#94a3b8').fontSize(8).font('Helvetica').text('ResearchMind AI Platform — Confidential Report', 50, 20, { align: 'left' });
      
      // Footer
      doc.text(`Page ${i + 1} of ${pages.count}`, 50, 760, {
        align: 'right'
      });
    }

    doc.end();
  } catch (error) {
    console.error('PDF Download route failed:', error);
    return res.status(500).json({ message: 'Server error generating PDF report.' });
  }
});

module.exports = router;
