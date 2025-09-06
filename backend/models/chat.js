const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema({
  chatId: { type: String, required: true, unique: true },
  title: { type: String },
  email: String, // patient/user email
  doctorEmail: String, // assigned doctor (copied from user.primaryDoctorEmail at report generation time)
  messages: { type: Array, required: true },
  report: {
    summary: String,
    symptoms: [String],
    redFlags: [String],
    recommendations: [String],
    riskScore: Number,
    generatedAt: Date,
    sentAt: Date,
    format: { type: String, enum: ['pdf','html'], default: 'pdf' },
    pdfPath: String
  },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Derive title on save if missing
chatSchema.pre('save', function(next) {
  if (!this.title && Array.isArray(this.messages)) {
    const firstUser = this.messages.find(m => m && (m.sender === 'user' || m.role === 'user'));
    if (firstUser && firstUser.text) {
      this.title = firstUser.text.substring(0, 60);
    }
  }
  next();
});

module.exports = mongoose.model("Chat", chatSchema);
