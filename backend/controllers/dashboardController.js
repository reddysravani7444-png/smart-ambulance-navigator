const Hospital = require('../models/Hospital');
const Ambulance = require('../models/Ambulance');
const Trip = require('../models/Trip');
const { hospitalResponse, ambulanceResponse, tripResponse } = require('../utils/responses');

async function dashboard(req, res, next) {
  try {
    const [hospitals, ambulances, trips] = await Promise.all([
      Hospital.find().sort({ name: 1 }),
      Ambulance.find().sort({ ambulanceNumber: 1 }),
      Trip.find().populate('ambulance').populate('hospital').sort({ createdAt: -1 }).limit(8)
    ]);
    return res.json({
      hospitals: hospitals.length,
      ambulances: ambulances.length,
      availableAmbulances: ambulances.filter(ambulance => ambulance.status === 'available').length,
      totalTrips: await Trip.countDocuments(),
      hospitalsData: hospitals.map(hospitalResponse),
      ambulancesData: ambulances.map(ambulance => ambulanceResponse(ambulance, Boolean(req.user))),
      recentTrips: req.user ? trips.map(tripResponse) : []
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { dashboard };
