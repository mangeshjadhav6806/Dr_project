// backend/models/Appointment.js
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true
  },
  clinic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Clinic'
  },
  appointmentDate: {
    type: Date,
    required: [true, 'Please provide appointment date']
  },
  timeSlot: {
    startTime: {
      type: String,
      required: true
    },
    endTime: {
      type: String,
      required: true
    }
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'],
    default: 'pending'
  },
  reasonForVisit: {
    type: String,
    required: [true, 'Please provide reason for visit']
  },
  symptoms: [String],
  previousVisit: {
    type: Boolean,
    default: false
  },
  patientNotes: {
    type: String,
    maxlength: 500
  },
  doctorNotes: {
    type: String,
    maxlength: 1000
  },
  prescription: {
    medications: [{
      name: String,
      dosage: String,
      frequency: String,
      duration: String,
      instructions: String
    }],
    labTests: [String],
    followUpDate: Date,
    additionalNotes: String
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  paymentAmount: Number,
  paymentMethod: String,
  transactionId: String,
  cancellationReason: String,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancelledAt: Date,
  confirmedAt: Date,
  completedAt: Date,
  reminderSent: {
    type: Boolean,
    default: false
  },
  feedbackSubmitted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for faster queries
appointmentSchema.index({ patient: 1, appointmentDate: -1 });
appointmentSchema.index({ doctor: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ appointmentDate: 1 });

// Check if appointment slot is available
appointmentSchema.statics.isSlotAvailable = async function(doctorId, date, startTime, endTime) {
  const existingAppointment = await this.findOne({
    doctor: doctorId,
    appointmentDate: date,
    'timeSlot.startTime': startTime,
    'timeSlot.endTime': endTime,
    status: { $in: ['pending', 'confirmed'] }
  });
  
  return !existingAppointment;
};

// Update appointment status
appointmentSchema.methods.updateStatus = async function(newStatus, userId) {
  this.status = newStatus;
  
  if (newStatus === 'confirmed') {
    this.confirmedAt = new Date();
  } else if (newStatus === 'completed') {
    this.completedAt = new Date();
  } else if (newStatus === 'cancelled' || newStatus === 'rejected') {
    this.cancelledAt = new Date();
    this.cancelledBy = userId;
  }
  
  await this.save();
};

// Virtual for duration
appointmentSchema.virtual('duration').get(function() {
  if (this.timeSlot && this.timeSlot.startTime && this.timeSlot.endTime) {
    const start = new Date(`2000-01-01 ${this.timeSlot.startTime}`);
    const end = new Date(`2000-01-01 ${this.timeSlot.endTime}`);
    return (end - start) / (1000 * 60); // Duration in minutes
  }
  return 0;
});

appointmentSchema.set('toJSON', { virtuals: true });
appointmentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Appointment', appointmentSchema);