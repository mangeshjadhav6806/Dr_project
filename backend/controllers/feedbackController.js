const Feedback = require('../models/Feedback');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { analyzeSentiment } = require('../utils/aiService');

// Submit feedback
exports.submitFeedback = async (req, res) => {
  try {
    const {
      doctorId,
      clinicId,
      appointmentId,
      rating,
      comment,
      aspects,
      wouldRecommend
    } = req.body;

    // Verify appointment exists and belongs to patient
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      patient: req.user.id,
      status: 'completed'
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Completed appointment not found'
      });
    }

    // Check if feedback already submitted
    const existingFeedback = await Feedback.findOne({
      appointment: appointmentId,
      patient: req.user.id
    });

    if (existingFeedback) {
      return res.status(400).json({
        success: false,
        message: 'Feedback already submitted for this appointment'
      });
    }

    // Analyze sentiment using AI
    let sentimentData = { sentiment: 'neutral', sentimentScore: 0 };
    if (comment) {
      try {
        sentimentData = await analyzeSentiment(comment);
      } catch (error) {
        console.error('Sentiment analysis failed:', error);
      }
    }

    // Create feedback
    const feedback = await Feedback.create({
      patient: req.user.id,
      doctor: doctorId,
      clinic: clinicId,
      appointment: appointmentId,
      rating,
      comment,
      aspects,
      wouldRecommend,
      sentiment: sentimentData.sentiment,
      sentimentScore: sentimentData.sentimentScore
    });

    // Mark appointment as feedback submitted
    appointment.feedbackSubmitted = true;
    await appointment.save();

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      feedback
    });
  } catch (error) {
    console.error('Submit Feedback Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting feedback',
      error: error.message
    });
  }
};

// Get doctor feedback
exports.getDoctorFeedback = async (req, res) => {
  try {
    const { page = 1, limit = 10, rating, sentiment } = req.query;

    const query = {
      doctor: req.params.doctorId,
      isVisible: true
    };

    if (rating) {
      query.rating = parseInt(rating);
    }

    if (sentiment) {
      query.sentiment = sentiment;
    }

    const skip = (page - 1) * limit;

    const feedback = await Feedback.find(query)
      .populate('patient', 'name profileImage')
      .sort('-createdAt')
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Feedback.countDocuments(query);

    // Calculate statistics
    const stats = await Feedback.aggregate([
      { $match: { doctor: query.doctor, isVisible: true } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalCount: { $sum: 1 },
          positiveCount: {
            $sum: { $cond: [{ $eq: ['$sentiment', 'positive'] }, 1, 0] }
          },
          neutralCount: {
            $sum: { $cond: [{ $eq: ['$sentiment', 'neutral'] }, 1, 0] }
          },
          negativeCount: {
            $sum: { $cond: [{ $eq: ['$sentiment', 'negative'] }, 1, 0] }
          }
        }
      }
    ]);

    res.json({
      success: true,
      count: feedback.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      stats: stats[0] || {
        avgRating: 0,
        totalCount: 0,
        positiveCount: 0,
        neutralCount: 0,
        negativeCount: 0
      },
      feedback
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching feedback',
      error: error.message
    });
  }
};

// Get clinic feedback
exports.getClinicFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({
      clinic: req.params.clinicId,
      isVisible: true
    })
      .populate('patient', 'name profileImage')
      .populate('doctor', 'specialization')
      .sort('-createdAt')
      .limit(20);

    res.json({
      success: true,
      count: feedback.length,
      feedback
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching feedback',
      error: error.message
    });
  }
};

// Get my feedback
exports.getMyFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({ patient: req.user.id })
      .populate('doctor')
      .populate('clinic', 'name')
      .sort('-createdAt');

    // Populate doctor user details
    for (let fb of feedback) {
      if (fb.doctor) {
        await fb.doctor.populate('user', 'name');
      }
    }

    res.json({
      success: true,
      count: feedback.length,
      feedback
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching feedback',
      error: error.message
    });
  }
};

// Reply to feedback
exports.replyToFeedback = async (req, res) => {
  try {
    const { content } = req.body;

    const feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    // Verify doctor owns this feedback
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor || feedback.doctor.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reply to this feedback'
      });
    }

    feedback.reply = {
      content,
      repliedBy: req.user.id,
      repliedAt: new Date()
    };

    await feedback.save();

    res.json({
      success: true,
      message: 'Reply added successfully',
      feedback
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error replying to feedback',
      error: error.message
    });
  }
};

// Mark feedback as helpful
exports.markHelpful = async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    feedback.helpfulCount += 1;
    await feedback.save();

    res.json({
      success: true,
      message: 'Marked as helpful',
      helpfulCount: feedback.helpfulCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking feedback',
      error: error.message
    });
  }
};