// backend/controllers/doctorController.js
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Feedback = require('../models/Feedback');

// Search and filter doctors
exports.searchDoctors = async (req, res) => {
  try {
    const {
      city,
      specialization,
      qualification,
      minFees,
      maxFees,
      minRating,
      sortBy,
      page = 1,
      limit = 10
    } = req.query;

    // Build query
    let query = {};

    // Join with User to filter by city
    const pipeline = [];

    // Lookup user data
    pipeline.push({
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'userDetails'
      }
    });

    pipeline.push({ $unwind: '$userDetails' });

    // Filter by approved and active
    pipeline.push({
      $match: {
        'userDetails.isApproved': true,
        'userDetails.isActive': true,
        availability: true
      }
    });

    // City filter
    if (city) {
      pipeline.push({
        $match: {
          'userDetails.address.city': new RegExp(city, 'i')
        }
      });
    }

    // Specialization filter
    if (specialization) {
      pipeline.push({
        $match: {
          specialization: new RegExp(specialization, 'i')
        }
      });
    }

    // Qualification filter
    if (qualification) {
      pipeline.push({
        $match: {
          qualification: new RegExp(qualification, 'i')
        }
      });
    }

    // Fees filter
    if (minFees || maxFees) {
      const feesMatch = {};
      if (minFees) feesMatch['fees.consultation'] = { $gte: Number(minFees) };
      if (maxFees) {
        feesMatch['fees.consultation'] = { 
          ...feesMatch['fees.consultation'], 
          $lte: Number(maxFees) 
        };
      }
      pipeline.push({ $match: feesMatch });
    }

    // Rating filter
    if (minRating) {
      pipeline.push({
        $match: {
          'rating.average': { $gte: Number(minRating) }
        }
      });
    }

    // Sort
    let sortOptions = {};
    switch (sortBy) {
      case 'rating':
        sortOptions = { 'rating.average': -1 };
        break;
      case 'experience':
        sortOptions = { experience: -1 };
        break;
      case 'fees_low':
        sortOptions = { 'fees.consultation': 1 };
        break;
      case 'fees_high':
        sortOptions = { 'fees.consultation': -1 };
        break;
      default:
        sortOptions = { 'rating.average': -1, experience: -1 };
    }

    pipeline.push({ $sort: sortOptions });

    // Pagination
    const skip = (page - 1) * limit;
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: parseInt(limit) });

    // Execute aggregation
    const doctors = await Doctor.aggregate(pipeline);

    // Get total count
    const countPipeline = pipeline.slice(0, -2); // Remove skip and limit
    countPipeline.push({ $count: 'total' });
    const countResult = await Doctor.aggregate(countPipeline);
    const total = countResult.length > 0 ? countResult[0].total : 0;

    res.json({
      success: true,
      count: doctors.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      doctors
    });
  } catch (error) {
    console.error('Search Doctors Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching doctors',
      error: error.message
    });
  }
};

// Get doctor by ID
exports.getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('user', '-password')
      .populate('clinic');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Get recent feedback
    const feedback = await Feedback.find({ doctor: doctor._id })
      .populate('patient', 'name profileImage')
      .sort('-createdAt')
      .limit(10);

    res.json({
      success: true,
      doctor,
      feedback
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor',
      error: error.message
    });
  }
};

// Create doctor profile
exports.createProfile = async (req, res) => {
  try {
    // Check if profile already exists
    const existingProfile = await Doctor.findOne({ user: req.user.id });
    if (existingProfile) {
      return res.status(400).json({
        success: false,
        message: 'Doctor profile already exists'
      });
    }

    const {
      specialization,
      qualification,
      experience,
      registrationNumber,
      fees,
      clinicName,
      clinicAddress,
      about,
      services,
      languages,
      education
    } = req.body;

    const doctor = await Doctor.create({
      user: req.user.id,
      specialization,
      qualification,
      experience,
      registrationNumber,
      fees,
      clinicName,
      clinicAddress,
      about,
      services,
      languages,
      education
    });

    res.status(201).json({
      success: true,
      message: 'Doctor profile created successfully. Awaiting admin approval.',
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating profile',
      error: error.message
    });
  }
};

// Update doctor profile
exports.updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      'specialization', 'qualification', 'experience', 'fees',
      'clinicName', 'clinicAddress', 'about', 'services',
      'languages', 'education', 'awards'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const doctor = await Doctor.findOneAndUpdate(
      { user: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message
    });
  }
};

// Add time slots
exports.addTimeSlots = async (req, res) => {
  try {
    const { day, slots } = req.body;

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found'
      });
    }

    // Check if day already has slots
    const existingDayIndex = doctor.timeSlots.findIndex(ts => ts.day === day);

    if (existingDayIndex !== -1) {
      // Add to existing day
      doctor.timeSlots[existingDayIndex].slots.push(...slots);
    } else {
      // Create new day entry
      doctor.timeSlots.push({ day, slots });
    }

    await doctor.save();

    res.json({
      success: true,
      message: 'Time slots added successfully',
      timeSlots: doctor.timeSlots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding time slots',
      error: error.message
    });
  }
};

// Update time slots
exports.updateTimeSlots = async (req, res) => {
  try {
    const { timeSlots } = req.body;

    const doctor = await Doctor.findOneAndUpdate(
      { user: req.user.id },
      { timeSlots },
      { new: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found'
      });
    }

    res.json({
      success: true,
      message: 'Time slots updated successfully',
      timeSlots: doctor.timeSlots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating time slots',
      error: error.message
    });
  }
};

// Delete time slot
exports.deleteTimeSlot = async (req, res) => {
  try {
    const { day, slotId } = req.params;

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found'
      });
    }

    const daySlots = doctor.timeSlots.find(ts => ts.day === day);
    if (!daySlots) {
      return res.status(404).json({
        success: false,
        message: 'Day not found'
      });
    }

    daySlots.slots = daySlots.slots.filter(slot => slot._id.toString() !== slotId);
    await doctor.save();

    res.json({
      success: true,
      message: 'Time slot deleted successfully',
      timeSlots: doctor.timeSlots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting time slot',
      error: error.message
    });
  }
};

// Update availability
exports.updateAvailability = async (req, res) => {
  try {
    const { availability } = req.body;

    const doctor = await Doctor.findOneAndUpdate(
      { user: req.user.id },
      { availability },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Availability updated successfully',
      availability: doctor.availability
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating availability',
      error: error.message
    });
  }
};

// Get dashboard stats
exports.getDashboardStats = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found'
      });
    }

    // Get appointment stats
    const totalAppointments = await Appointment.countDocuments({ doctor: doctor._id });
    const pendingAppointments = await Appointment.countDocuments({ 
      doctor: doctor._id, 
      status: 'pending' 
    });
    const upcomingAppointments = await Appointment.countDocuments({
      doctor: doctor._id,
      status: 'confirmed',
      appointmentDate: { $gte: new Date() }
    });

    // Get recent feedback
    const recentFeedback = await Feedback.find({ doctor: doctor._id })
      .populate('patient', 'name')
      .sort('-createdAt')
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalAppointments,
        pendingAppointments,
        upcomingAppointments,
        rating: doctor.rating,
        recentFeedback
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
};