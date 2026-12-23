const mongoose = require('mongoose');

const ambulanceSchema = new mongoose.Schema({
  ambulanceNumber: { type: String, required: true, trim: true, unique: true, maxlength: 40 },
  driverName: { type: String, required: true, trim: true, maxlength: 100 },
  phoneNumber: { type: String, trim: true, default: '', maxlength: 30 },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  status: { type: String, enum: ['available', 'on_trip', 'maintenance'], default: 'available' }
}, { timestamps: true });

module.exports = mongoose.model('Ambulance', ambulanceSchema);
