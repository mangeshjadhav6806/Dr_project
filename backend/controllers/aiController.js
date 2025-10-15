
// ============================================
// backend/controllers/aiController.js
// ============================================

const { checkSymptoms, suggestDoctors: aiSuggest, chatbotResponse, analyzeSentiment } = require('../utils/aiService');
const Doctor = require('../models/Doctor');

// Symptom checker
exports.symptomCheck = async (req, res) => {
  try {
    const { symptoms } = req.body;

    if (!symptoms || symptoms.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide symptoms'
      });
    }

    const result = await checkSymptoms(symptoms);

    res.json({
      success: true,
      result
    });
  } catch (error) {
    console.error('Symptom Check Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing symptom check',
      error: error.message
    });
  }
};

// AI-powered doctor suggestions
exports.suggestDoctors = async (req, res) => {
  try {
    const { filters, doctorIds } = req.body;

    // Get doctors
    let doctors;
    if (doctorIds && doctorIds.length > 0) {
      doctors = await Doctor.find({ _id: { $in: doctorIds } })
        .populate('user', 'name address')
        .limit(10);
    } else {
      // Search based on filters
      const query = { availability: true };
      
      if (filters.specialization) {
        query.specialization = new RegExp(filters.specialization, 'i');
      }
      
      if (filters.maxFees) {
        query['fees.consultation'] = { $lte: filters.maxFees };
      }

      doctors = await Doctor.find(query)
        .populate('user', 'name address')
        .sort('-rating.average -experience')
        .limit(10);
    }

    if (doctors.length === 0) {
      return res.json({
        success: true,
        message: 'No doctors found matching criteria',
        suggestions: []
      });
    }

    // Format doctors for AI
    const doctorsData = doctors.map(d => ({
      ...d.toObject(),
      userDetails: d.user
    }));

    // Get AI suggestions
    const aiSuggestions = await aiSuggest(filters || {}, doctorsData);

    // Match suggestions with actual doctors
    const suggestions = aiSuggestions.map(suggestion => {
      const doctor = doctorsData[suggestion.doctorIndex];
      return {
        doctor,
        reason: suggestion.reason,
        matchScore: suggestion.matchScore || 0.8
      };
    });

    res.json({
      success: true,
      count: suggestions.length,
      suggestions
    });
  } catch (error) {
    console.error('AI Suggest Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating suggestions',
      error: error.message
    });
  }
};

// Chatbot
exports.chatbot = async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a message'
      });
    }

    const response = await chatbotResponse(message, conversationHistory || []);

    res.json({
      success: true,
      response
    });
  } catch (error) {
    console.error('Chatbot Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing chat',
      error: error.message
    });
  }
};

// Analyze feedback sentiment
exports.analyzeFeedbackSentiment = async (req, res) => {
  try {
    const { feedbackText } = req.body;

    if (!feedbackText) {
      return res.status(400).json({
        success: false,
        message: 'Please provide feedback text'
      });
    }

    const analysis = await analyzeSentiment(feedbackText);

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error analyzing sentiment',
      error: error.message
    });
  }
};