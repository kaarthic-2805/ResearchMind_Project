const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const papersRoutes = require('./routes/papers');
const analysisRoutes = require('./routes/analysis');
const chatRoutes = require('./routes/chat');
const reportsRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes wiring
app.use('/api/auth', authRoutes);
app.use('/api/papers', papersRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/reports', reportsRoutes);

// Simple health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'backend' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err.message);
  res.status(500).json({
    message: 'An unexpected server error occurred.',
    error: err.message
  });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
