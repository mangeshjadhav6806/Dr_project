// backend/models/Clinic.js
const mongoose = require('mongoose');

const clinicSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: [true, 'Please provide clinic/hospital name'],
    trim: true
  },
  type: {
    type: String,
    enum: ['Clinic', 'Hospital', 'Diagnostic Center', 'Nursing Home'],
    required: true
  },
  registrationNumber: {
    type: String,
    required: [true, 'Please provide registration number'],
    unique: true
  },
  address: {
    street: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    zipCode: {
      type: String,
      required: true
    },
    country: {
      type: String,
      default: 'India'
    },
    landmark: String
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  },
  contactNumber: {
    type: String,
    required: [true, 'Please provide contact number'],
    match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
  },
  alternateNumber: String,
  email: {
    type: String,
    required: [true, 'Please provide email'],
    lowercase: true
  },
  website: String,
  timings: {
    openingTime: {
      type: String,
      required: true,
      default: '09:00'
    },
    closingTime: {
      type: String,
      required: true,
      default: '18:00'
    },
    workingDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    }
  },
  facilities: [{
    type: String,
    enum: [
      'Emergency Services',
      'ICU',
      'Pharmacy',
      'Laboratory',
      'X-Ray',
      'Ultrasound',
      'ECG',
      'CT Scan',
      'MRI',
      'Ambulance',
      'Blood Bank',
      'Surgery',
      'Dialysis',
      'Physiotherapy',
      'Cafeteria',
      'Parking',
      'Wheelchair Access',
      'Elevator',
      'Waiting Room'
    ]
  }],
  specializations: [{
    type: String
  }],
  doctors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  }],
  images: [{
    url: String,
    caption: String
  }],
  description: {
    type: String,
    maxlength: 1000
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  totalAppointments: {
    type: Number,
    default: 0
  },
  verified: {
    type: Boolean,
    default: false
  },
  insuranceAccepted: [String],
  paymentMethods: {
    type: [String],
    enum: ['Cash', 'Card', 'UPI', 'Insurance'],
    default: ['Cash', 'Card', 'UPI']
  }
}, {
  timestamps: true
});

// Geospatial index for location-based queries
clinicSchema.index({ location: '2dsphere' });
clinicSchema.index({ 'address.city': 1 });

// Calculate average rating
clinicSchema.methods.calculateRating = async function() {
  const Feedback = mongoose.model('Feedback');
  const stats = await Feedback.aggregate([
    { $match: { clinic: this._id } },
    {
      $group: {
        _id: '$clinic',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 }
      }
    }
  ]);

  if (stats.length > 0) {
    this.rating.average = Math.round(stats[0].avgRating * 10) / 10;
    this.rating.count = stats[0].count;
  } else {
    this.rating.average = 0;
    this.rating.count = 0;
  }

  await this.save();
};

module.exports = mongoose.model('Clinic', clinicSchema);