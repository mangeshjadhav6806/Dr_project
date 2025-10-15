// backend/routes/appointment.js
const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Book appointment (patient only)
router.post('/', authorize('patient'), appointmentController.bookAppointment);

// Get my appointments
router.get('/my', appointmentController.getMyAppointments);

// Get doctor's appointments
router.get('/doctor', authorize('doctor'), appointmentController.getDoctorAppointments);

// Get single appointment
router.get('/:id', appointmentController.getAppointmentById);

// Update appointment status (doctor)
router.put('/:id/status', authorize('doctor'), appointmentController.updateAppointmentStatus);

// Add prescription (doctor)
router.put('/:id/prescription', authorize('doctor'), appointmentController.addPrescription);

// Cancel appointment
router.delete('/:id', appointmentController.cancelAppointment);

// Check slot availability
router.post('/check-availability', appointmentController.checkSlotAvailability);

module.exports = router;