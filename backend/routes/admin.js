const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// All routes require admin authorization
router.use(protect, authorize('admin'));

// Dashboard stats
router.get('/stats', adminController.getDashboardStats);

// Pending approvals
router.get('/pending', adminController.getPendingApprovals);

// Approve/reject doctor or clinic
router.put('/approve/:userId', adminController.approveUser);
router.put('/reject/:userId', adminController.rejectUser);

// Block/unblock user
router.put('/block/:userId', adminController.blockUser);
router.put('/unblock/:userId', adminController.unblockUser);

// Get all users
router.get('/users', adminController.getAllUsers);

// Get reports
router.get('/reports/appointments', adminController.getAppointmentReports);
router.get('/reports/doctors', adminController.getDoctorReports);

module.exports = router;
