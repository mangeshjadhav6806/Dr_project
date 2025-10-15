// backend/controllers/appointmentController.js
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { sendAppointmentConfirmation, sendAppointmentRequestToDoctor, sendAppointmentCancellation } = require('../utils/emailService');

// Book appointment
exports.bookAppointment = async (req, res) => {
  try {
    const {
      doctorId,
      clinicId,
      appointmentDate,
      timeSlot,
      reasonForVisit,
      symptoms,
      previousVisit,
      patientNotes
    } = req.body;

    // Validate doctor
    const doctor = await Doctor.findById(doctorId).populate('user');
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    if (!doctor.availability) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is currently unavailable'
      });
    }

    // Check if slot is available
    const isAvailable = await Appointment.isSlotAvailable(
      doctorId,
      new Date(appointmentDate),
      timeSlot.startTime,
      timeSlot.endTime
    );

    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already booked'
      });
    }

    // Create appointment
    const appointment = await Appointment.create({
      patient: req.user.id,
      doctor: doctorId,
      clinic: clinicId,
      appointmentDate: new Date(appointmentDate),
      timeSlot,
      reasonForVisit,
      symptoms,
      previousVisit,
      patientNotes,
      paymentAmount: doctor.fees.consultation
    });

    // Populate for email
    await appointment.populate('patient doctor');

    // Send email notifications
    const patient = await User.findById(req.user.id);
    await sendAppointmentRequestToDoctor(appointment, patient, doctor);

    res.status(201).json({
      success: true,
      message: 'Appointment request sent successfully',
      appointment
    });
  } catch (error) {
    console.error('Book Appointment Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error booking appointment',
      error: error.message
    });
  }
};

// Get my appointments
exports.getMyAppointments = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = {};

    // Filter based on user role
    if (req.user.role === 'patient') {
      query.patient = req.user.id;
    } else if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user.id });
      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: 'Doctor profile not found'
        });
      }
      query.doctor = doctor._id;
    }

    // Filter by status if provided
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const appointments = await Appointment.find(query)
      .populate('patient', 'name email phone profileImage')
      .populate('doctor')
      .populate('clinic', 'name address')
      .sort('-appointmentDate')
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Appointment.countDocuments(query);

    // Populate doctor's user details
    for (let apt of appointments) {
      if (apt.doctor) {
        await apt.doctor.populate('user', 'name email phone');
      }
    }

    res.json({
      success: true,
      count: appointments.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      appointments
    });
  } catch (error) {
    console.error('Get Appointments Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments',
      error: error.message
    });
  }
};

// Get doctor's appointments
exports.getDoctorAppointments = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found'
      });
    }

    const { status, date } = req.query;
    const query = { doctor: doctor._id };

    if (status) {
      query.status = status;
    }

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.appointmentDate = {
        $gte: startDate,
        $lt: endDate
      };
    }

    const appointments = await Appointment.find(query)
      .populate('patient', 'name email phone profileImage address')
      .populate('clinic', 'name address')
      .sort('appointmentDate timeSlot.startTime');

    res.json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments',
      error: error.message
    });
  }
};

// Get appointment by ID
exports.getAppointmentById = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name email phone profileImage address')
      .populate('doctor')
      .populate('clinic', 'name address contactNumber');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Populate doctor's user details
    await appointment.doctor.populate('user', 'name email phone');

    // Check authorization
    const doctor = await Doctor.findOne({ user: req.user.id });
    const isPatient = appointment.patient._id.toString() === req.user.id;
    const isDoctor = doctor && appointment.doctor._id.toString() === doctor._id.toString();

    if (!isPatient && !isDoctor && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this appointment'
      });
    }

    res.json({
      success: true,
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching appointment',
      error: error.message
    });
  }
};

// Update appointment status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status, doctorNotes } = req.body;

    const appointment = await Appointment.findById(req.params.id)
      .populate('patient')
      .populate('doctor');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Verify doctor owns this appointment
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor || appointment.doctor._id.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this appointment'
      });
    }

    // Update status
    await appointment.updateStatus(status, req.user.id);

    if (doctorNotes) {
      appointment.doctorNotes = doctorNotes;
      await appointment.save();
    }

    // Send email notification
    if (status === 'confirmed') {
      await appointment.doctor.populate('user');
      await sendAppointmentConfirmation(appointment, appointment.patient, appointment.doctor);
    }

    res.json({
      success: true,
      message: `Appointment ${status} successfully`,
      appointment
    });
  } catch (error) {
    console.error('Update Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating appointment status',
      error: error.message
    });
  }
};

// Add prescription
exports.addPrescription = async (req, res) => {
  try {
    const { medications, labTests, followUpDate, additionalNotes } = req.body;

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Verify doctor owns this appointment
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor || appointment.doctor.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add prescription'
      });
    }

    // Appointment must be confirmed or completed
    if (!['confirmed', 'completed'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot add prescription to this appointment'
      });
    }

    appointment.prescription = {
      medications,
      labTests,
      followUpDate,
      additionalNotes
    };

    await appointment.save();

    res.json({
      success: true,
      message: 'Prescription added successfully',
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding prescription',
      error: error.message
    });
  }
};

// Cancel appointment
exports.cancelAppointment = async (req, res) => {
  try {
    const { cancellationReason } = req.body;

    const appointment = await Appointment.findById(req.params.id)
      .populate('patient')
      .populate('doctor');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check authorization
    const doctor = await Doctor.findOne({ user: req.user.id });
    const isPatient = appointment.patient._id.toString() === req.user.id;
    const isDoctor = doctor && appointment.doctor._id.toString() === doctor._id.toString();

    if (!isPatient && !isDoctor) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this appointment'
      });
    }

    // Cannot cancel completed appointments
    if (appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel completed appointment'
      });
    }

    appointment.status = 'cancelled';
    appointment.cancellationReason = cancellationReason || 'No reason provided';
    appointment.cancelledBy = req.user.id;
    appointment.cancelledAt = new Date();

    await appointment.save();

    // Send cancellation email
    await appointment.doctor.populate('user');
    await sendAppointmentCancellation(
      appointment,
      appointment.patient,
      appointment.doctor,
      appointment.cancellationReason
    );

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling appointment',
      error: error.message
    });
  }
};

// Check slot availability
exports.checkSlotAvailability = async (req, res) => {
  try {
    const { doctorId, appointmentDate, startTime, endTime } = req.body;

    const isAvailable = await Appointment.isSlotAvailable(
      doctorId,
      new Date(appointmentDate),
      startTime,
      endTime
    );

    res.json({
      success: true,
      available: isAvailable
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking availability',
      error: error.message
    });
  }
};