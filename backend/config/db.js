const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Hospital = require('../models/Hospital');
const Ambulance = require('../models/Ambulance');
const User = require('../models/User');
const { hashPassword } = require('../utils/auth');

async function seedDemoData() {
  const [hospitalCount, ambulanceCount] = await Promise.all([
    Hospital.countDocuments(),
    Ambulance.countDocuments()
  ]);
  const seedPath = path.join(__dirname, '..', 'data', 'db.json');
  if (!fs.existsSync(seedPath)) return;
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

  if (!hospitalCount && Array.isArray(seed.hospitals) && seed.hospitals.length) {
    await Hospital.insertMany(seed.hospitals.map(hospital => ({
      name: hospital.name,
      address: hospital.address || 'Address not provided',
      latitude: hospital.latitude ?? hospital.lat,
      longitude: hospital.longitude ?? hospital.lng,
      availableBeds: hospital.availableBeds ?? hospital.bedsAvailable ?? 0,
      specialties: hospital.specialties || ['General'],
      contactNumber: hospital.contactNumber || hospital.phone || '',
      status: 'active'
    })));
  }
  if (!ambulanceCount && Array.isArray(seed.ambulances) && seed.ambulances.length) {
    await Ambulance.insertMany(seed.ambulances.map(ambulance => ({
      ambulanceNumber: ambulance.ambulanceNumber || ambulance.vehicleNo,
      driverName: ambulance.driverName || ambulance.driver,
      phoneNumber: ambulance.phoneNumber || '',
      latitude: ambulance.latitude ?? ambulance.lat,
      longitude: ambulance.longitude ?? ambulance.lng,
      status: ambulance.status === 'On Trip' ? 'on_trip' : 'available'
    })));
  }
}

async function ensureAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!ADMIN_EMAIL && !ADMIN_PASSWORD) return;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set both ADMIN_EMAIL and ADMIN_PASSWORD to bootstrap an administrator.');
  }
  if (ADMIN_PASSWORD.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }
  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.toLowerCase() },
    {
      $set: { name: ADMIN_NAME || 'Administrator', password: passwordHash, role: 'admin' },
      $setOnInsert: { email: ADMIN_EMAIL.toLowerCase() }
    },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
  );
}

async function connectDB() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required in backend/.env.');
  await mongoose.connect(process.env.MONGODB_URI);
  await seedDemoData();
  await ensureAdmin();
  console.log('Connected to MongoDB.');
}

module.exports = connectDB;
