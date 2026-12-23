const mongoose = require('mongoose');

const emergencySchema = new mongoose.Schema({
  patientName: { type: String, required: true, trim: true, maxlength: 120 },
  contactNumber: { type: String, required: true, trim: true, maxlength: 30 },
  patientCondition: { type: String, required: true, trim: true, maxlength: 500 },
  requiredSpecialty: { type: String, required: true, trim: true, maxlength: 100 },
  priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'high' },
  pickupLocation: { type: String, required: true, trim: true, maxlength: 300 },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  status: { type: String, enum: ['requested', 'dispatching', 'dispatched', 'completed', 'cancelled'], default: 'requested' },
  ambulance: { type: mongoose.Schema.Types.ObjectId, ref: 'Ambulance', default: null },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Emergency', emergencySchema);
