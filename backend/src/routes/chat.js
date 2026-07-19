const express = require('express');
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const ChatHistory = require('../models/ChatHistory');
const aiServiceClient = require('../services/aiServiceClient');

const router = express.Router();

// POST /chat/:paperId (sends a question, runs RAG QA, saves to database)
router.post('/:paperId', auth, async (req, res) => {
  const { paperId } = req.params;
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ message: 'Question is required.' });
  }

  try {
    // 1. Verify paper ownership
    const paper = await Paper.findById(paperId);
    if (!paper) {
      return res.status(404).json({ message: 'Paper not found.' });
    }
    if (paper.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // 2. Query the AI Service for RAG QA
    const queryResult = await aiServiceClient.query(paperId, question);
    const { answer, sources } = queryResult;

    // 3. Save to database
    const chatLog = await ChatHistory.create({
      paperId,
      userId: req.user.id,
      question,
      answer,
      sourcesJson: sources
    });

    return res.status(201).json(chatLog);
  } catch (error) {
    console.error('RAG QA error:', error);
    return res.status(500).json({ message: 'Server error during PDF chat session.' });
  }
});

// GET /chat/:paperId (fetches chat logs)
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

    const history = await ChatHistory.findByPaperId(paperId, req.user.id);
    return res.json(history);
  } catch (error) {
    console.error('Fetch chat history error:', error);
    return res.status(500).json({ message: 'Server error fetching chat history.' });
  }
});

module.exports = router;
