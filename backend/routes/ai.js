// backend/routes/ai.js
const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect, optionalAuth } = require('../middleware/auth');

// Symptom checker - public access
router.post('/symptom-check', aiController.symptomCheck);

// AI doctor suggestions
router.post('/suggest-doctors', aiController.suggestDoctors);

// Chatbot
router.post('/chat', aiController.chatbot);

// Analyze feedback sentiment (protected - admin only for manual analysis)
router.post('/analyze-sentiment', protect, aiController.analyzeFeedbackSentiment);

module.exports = router;