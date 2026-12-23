const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'ambulance_operator'], default: 'ambulance_operator' }
}, { timestamps: true });

userSchema.set('toJSON', {
  transform(_doc, value) {
    delete value.password;
    delete value.__v;
    return value;
  }
});

module.exports = mongoose.model('User', userSchema);
