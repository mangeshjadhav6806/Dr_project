// backend/models/Feedback.js
const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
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
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true
  },
  rating: {
    type: Number,
    required: [true, 'Please provide a rating'],
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    maxlength: 1000
  },
  aspects: {
    waitingTime: {
      type: Number,
      min: 1,
      max: 5
    },
    staffBehavior: {
      type: Number,
      min: 1,
      max: 5
    },
    cleanliness: {
      type: Number,
      min: 1,
      max: 5
    },
    facilities: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  sentiment: {
    type: String,
    enum: ['positive', 'neutral', 'negative'],
    default: 'neutral'
  },
  sentimentScore: {
    type: Number,
    min: -1,
    max: 1
  },
  wouldRecommend: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: true
  },
  reply: {
    content: String,
    repliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    repliedAt: Date
  },
  isVisible: {
    type: Boolean,
    default: true
  },
  helpfulCount: {
    type: Number,
    default: 0
  },
  reportedCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
feedbackSchema.index({ doctor: 1, createdAt: -1 });
feedbackSchema.index({ clinic: 1, createdAt: -1 });
feedbackSchema.index({ patient: 1 });
feedbackSchema.index({ rating: -1 });

// Update doctor rating after feedback
feedbackSchema.post('save', async function() {
  const Doctor = mongoose.model('Doctor');
  const doctor = await Doctor.findById(this.doctor);
  if (doctor) {
    await doctor.calculateRating();
  }
  
  if (this.clinic) {
    const Clinic = mongoose.model('Clinic');
    const clinic = await Clinic.findById(this.clinic);
    if (clinic) {
      await clinic.calculateRating();
    }
  }
});

// Update ratings when feedback is deleted
feedbackSchema.post('remove', async function() {
  const Doctor = mongoose.model('Doctor');
  const doctor = await Doctor.findById(this.doctor);
  if (doctor) {
    await doctor.calculateRating();
  }
  
  if (this.clinic) {
    const Clinic = mongoose.model('Clinic');
    const clinic = await Clinic.findById(this.clinic);
    if (clinic) {
      await clinic.calculateRating();
    }
  }
});

module.exports = mongoose.model('Feedback', feedbackSchema);