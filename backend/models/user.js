const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  dob: { type: String },
  residential: { type: String },
  permanent: { type: String },
  filePath: { type: String },
  role: { type: String, enum: ['user','doctor','admin'], default: 'user' },
  // Patient-side fields
  primaryDoctorEmail: { type: String },
  consentForShare: { type: Boolean, default: false },
  // Doctor profile fields (optional depending on role)
  specialization: { type: String },          // e.g. Cardiology, General Medicine
  qualifications: { type: String },          // comma-separated or free text
  licenseNumber: { type: String },           // medical registration id
  yearsOfExperience: { type: Number },
  clinicName: { type: String },
  clinicAddress: { type: String },
  consultationModes: { type: [String], default: [] }, // ['in-person','telehealth']
  availabilityNote: { type: String }          // free-form schedule/notes
});

// 🔐 Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 🔐 Add method to compare password
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('user', userSchema);
