const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  address: { type: String, required: true, trim: true, maxlength: 300 },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  availableBeds: { type: Number, required: true, min: 0, validate: Number.isInteger },
  specialties: { type: [String], required: true, validate: values => values.length > 0 },
  contactNumber: { type: String, trim: true, default: '', maxlength: 30 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

module.exports = mongoose.model('Hospital', hospitalSchema);
