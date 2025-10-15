// backend/routes/doctor.js
const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const { protect, authorize, checkApproval } = require('../middleware/auth');

// Public routes
router.get('/', doctorController.searchDoctors);
router.get('/:id', doctorController.getDoctorById);

// Protected routes - Doctor only
router.post('/profile', protect, authorize('doctor'), doctorController.createProfile);
router.put('/profile', protect, authorize('doctor'), doctorController.updateProfile);
router.post('/timeslots', protect, authorize('doctor'), checkApproval, doctorController.addTimeSlots);
router.put('/timeslots', protect, authorize('doctor'), checkApproval, doctorController.updateTimeSlots);
router.delete('/timeslots/:day/:slotId', protect, authorize('doctor'), doctorController.deleteTimeSlot);
router.put('/availability', protect, authorize('doctor'), doctorController.updateAvailability);

// Get doctor dashboard data
router.get('/dashboard/stats', protect, authorize('doctor'), checkApproval, doctorController.getDashboardStats);

module.exports = router;