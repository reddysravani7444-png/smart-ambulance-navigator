const Trip = require('../models/Trip');
const Ambulance = require('../models/Ambulance');
const Emergency = require('../models/Emergency');
const { tripResponse } = require('../utils/responses');

async function listTrips(_req, res, next) {
  try {
    const trips = await Trip.find().populate('ambulance').populate('hospital').sort({ createdAt: -1 });
    return res.json(trips.map(tripResponse));
  } catch (error) {
    return next(error);
  }
}

async function completeTrip(req, res, next) {
  try {
    const trip = await Trip.findOneAndUpdate(
      { _id: req.params.id, status: 'dispatched' },
      { status: 'completed', completedAt: new Date() },
      { returnDocument: 'after' }
    );
    if (!trip) {
      const exists = await Trip.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        error: exists ? 'This trip has already been completed.' : 'Trip not found.'
      });
    }
    await Promise.all([
      Ambulance.findOneAndUpdate({ _id: trip.ambulance, status: 'on_trip' }, { status: 'available' }),
      Emergency.findByIdAndUpdate(trip.emergency, { status: 'completed' })
    ]);
    const populated = await Trip.findById(trip._id).populate('ambulance').populate('hospital');
    return res.json(tripResponse(populated));
  } catch (error) {
    return next(error);
  }
}

module.exports = { listTrips, completeTrip };
