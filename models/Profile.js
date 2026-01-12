const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Personal Details
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  gender: {
    type: String,
    required: true,
    enum: ['male', 'female', 'other']
  },
  dob: {
    type: Date,
    required: true
  },
  birthPlace: {
    type: String,
    trim: true
  },
  birthTime: {
    type: String,
    trim: true
  },
  age: {
    type: Number,
    required: true
  },
  height: {
    type: String,
    trim: true
  },
  education: {
    type: String,
    trim: true
  },
  occupation: {
    type: String,
    trim: true
  },
  about: {
    type: String,
    trim: true
  },
  // Family Details
  fatherName: {
    type: String,
    required: true,
    trim: true
  },
  motherName: {
    type: String,
    required: true,
    trim: true
  },
  gotra: {
    type: String,
    trim: true
  },
  siblings: [{
    name: {
      type: String,
      trim: true
    },
    relation: {
      type: String,
      enum: ['brother', 'sister'],
      trim: true
    },
    age: {
      type: Number
    }
  }],
  // Location Details
  city: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  // Status
  maritalStatus: {
    type: String,
    default: 'unmarried',
    enum: ['unmarried']
  },
  // Media
  photos: [{
    type: String
  }],
  // Contact Info (hidden by default)
  contactInfo: {
    phone: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    showPhone: {
      type: Boolean,
      default: false
    },
    showEmail: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Calculate age before saving
profileSchema.pre('save', function(next) {
  if (this.dob) {
    const today = new Date();
    const birthDate = new Date(this.dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    this.age = age;
  }
  next();
});

module.exports = mongoose.model('Profile', profileSchema);

