const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/auth');

// Submit feedback (patient only)
router.post('/', protect, authorize('patient'), feedbackController.submitFeedback);

// Get feedback for doctor
router.get('/doctor/:doctorId', feedbackController.getDoctorFeedback);

// Get feedback for clinic
router.get('/clinic/:clinicId', feedbackController.getClinicFeedback);

// Get my feedback (patient)
router.get('/my', protect, authorize('patient'), feedbackController.getMyFeedback);

// Reply to feedback (doctor)
router.put('/:id/reply', protect, authorize('doctor'), feedbackController.replyToFeedback);

// Mark feedback as helpful
router.put('/:id/helpful', protect, feedbackController.markHelpful);

module.exports = router;
