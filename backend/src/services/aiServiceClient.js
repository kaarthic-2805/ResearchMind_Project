const axios = require('axios');
require('dotenv').config();

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

const aiServiceClient = {
  /**
   * Uploads a PDF to the AI service for ingestion.
   * @param {Buffer} fileBuffer 
   * @param {string} filename 
   */
  async ingest(fileBuffer, filename) {
    const formData = new FormData();
    const blob = new Blob([fileBuffer], { type: 'application/pdf' });
    formData.append('file', blob, filename);

    const response = await axios.post(`${AI_SERVICE_URL}/ingest`, formData);
    return response.data;
  },

  /**
   * Triggers the multi-agent analysis crew for a paper.
   * @param {string} paperId 
   */
  async analyze(paperId) {
    const response = await axios.post(`${AI_SERVICE_URL}/analyze/${paperId}`);
    return response.data;
  },

  /**
   * Runs a RAG QA query against the paper's vectors.
   * @param {string} paperId 
   * @param {string} question 
   */
  async query(paperId, question) {
    const response = await axios.post(`${AI_SERVICE_URL}/query`, {
      paper_id: paperId,
      question: question
    });
    return response.data;
  },

  /**
   * Deletes a paper from the ChromaDB vector database.
   * @param {string} paperId 
   */
  async deletePaper(paperId) {
    const response = await axios.delete(`${AI_SERVICE_URL}/papers/${paperId}`);
    return response.data;
  }
};

module.exports = aiServiceClient;
