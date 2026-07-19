const express = require('express');
const multer = require('multer');
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const aiServiceClient = require('../services/aiServiceClient');

const router = express.Router();

// Multer memory storage configuration (only allow PDF files)
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// POST /papers/upload
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No PDF file uploaded.' });
  }

  try {
    // 1. Ingest into AI Service
    const ingestResult = await aiServiceClient.ingest(req.file.buffer, req.file.originalname);
    const { paper_id, filename, sections } = ingestResult;

    // 2. Store metadata in MySQL
    // Try to guess a clean title from filename if not available
    const guessedTitle = filename.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
    
    // We store the paper record
    const paper = await Paper.create({
      id: paper_id,
      userId: req.user.id,
      filename: filename
    });

    // Optionally update metadata if the parser detects title/authors
    // (We will let the CrewAI analysis step do this in depth, or populate some defaults now)
    await Paper.updateMetadata(paper_id, {
      title: guessedTitle,
      authors: 'Pending Analysis'
    });

    return res.status(201).json({
      message: 'Paper uploaded and ingested successfully.',
      paper: {
        id: paper_id,
        filename,
        title: guessedTitle,
        status: paper.status,
        sections
      }
    });
  } catch (error) {
    console.error('Upload & Ingest error:', error);
    return res.status(500).json({ message: 'Server error during paper ingestion.' });
  }
});

// GET /papers
router.get('/', auth, async (req, res) => {
  try {
    const papers = await Paper.findByUserId(req.user.id);
    return res.json(papers);
  } catch (error) {
    console.error('Get papers error:', error);
    return res.status(500).json({ message: 'Server error fetching papers list.' });
  }
});

// DELETE /papers/:id
router.delete('/:id', auth, async (req, res) => {
  const paperId = req.params.id;

  try {
    // Check ownership
    const paper = await Paper.findById(paperId);
    if (!paper) {
      return res.status(404).json({ message: 'Paper not found.' });
    }
    if (paper.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // 1. Delete from AI Service vector store
    try {
      await aiServiceClient.deletePaper(paperId);
    } catch (err) {
      console.warn(`Vector store delete failed for ${paperId}, continuing...`, err.message);
    }

    // 2. Delete from MySQL (cascade will delete analysis results & chat history)
    await Paper.delete(paperId);

    return res.json({ message: 'Paper deleted successfully.' });
  } catch (error) {
    console.error('Delete paper error:', error);
    return res.status(500).json({ message: 'Server error deleting paper.' });
  }
});

module.exports = router;
