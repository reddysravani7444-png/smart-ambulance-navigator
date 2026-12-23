const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  emergency: { type: mongoose.Schema.Types.ObjectId, ref: 'Emergency', required: true },
  ambulance: { type: mongoose.Schema.Types.ObjectId, ref: 'Ambulance', required: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  patientName: { type: String, required: true },
  patientCondition: { type: String, required: true },
  priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], required: true },
  pickupLatitude: { type: Number, required: true },
  pickupLongitude: { type: Number, required: true },
  distanceKm: { type: Number, required: true },
  etaMinutes: { type: Number, required: true },
  status: { type: String, enum: ['dispatched', 'completed'], default: 'dispatched' },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Trip', tripSchema);
