const Emergency = require('../models/Emergency');
const Hospital = require('../models/Hospital');
const Ambulance = require('../models/Ambulance');
const Trip = require('../models/Trip');
const { hospitalResponse, ambulanceResponse, tripResponse } = require('../utils/responses');
const { distanceKm, nearestByLocation } = require('../utils/location');

function normalizePriority(priority) {
  const value = String(priority || 'high').toLowerCase();
  return ['critical', 'high', 'medium', 'low'].includes(value) ? value : null;
}

function emergencyInput(body, legacy = false) {
  return {
    patientName: body.patientName || (legacy ? 'Emergency patient' : ''),
    contactNumber: body.contactNumber || (legacy ? 'Not provided' : ''),
    patientCondition: body.patientCondition || body.condition || '',
    requiredSpecialty: body.requiredSpecialty || body.condition || '',
    priority: normalizePriority(body.priority),
    pickupLocation: body.pickupLocation || (legacy ? 'Location provided by coordinates' : ''),
    latitude: body.latitude ?? body.patientLat,
    longitude: body.longitude ?? body.patientLng
  };
}

async function createEmergency(req, res, next) {
  try {
    const input = emergencyInput(req.body);
    if (!input.priority) return res.status(400).json({ error: 'Priority must be critical, high, medium or low.' });
    const emergency = await Emergency.create(input);
    return res.status(201).json(emergency);
  } catch (error) {
    return next(error);
  }
}

async function listEmergencies(_req, res, next) {
  try {
    const emergencies = await Emergency.find()
      .populate('ambulance', 'ambulanceNumber driverName')
      .populate('hospital', 'name')
      .sort({ createdAt: -1 });
    return res.json(emergencies);
  } catch (error) {
    return next(error);
  }
}

async function getEmergency(req, res, next) {
  try {
    const emergency = await Emergency.findById(req.params.id)
      .populate('ambulance', 'ambulanceNumber driverName')
      .populate('hospital', 'name');
    if (!emergency) return res.status(404).json({ error: 'Emergency request not found.' });
    return res.json(emergency);
  } catch (error) {
    return next(error);
  }
}

async function suitableHospitals(req, res, next) {
  try {
    const { latitude, longitude, specialty } = req.query;
    const matching = await Hospital.find({
      status: 'active',
      availableBeds: { $gt: 0 },
      $or: [
        { specialties: { $regex: new RegExp(`^${escapeRegex(specialty)}$`, 'i') } },
        { specialties: { $regex: /^general$/i } }
      ]
    });
    const sorted = nearestByLocation(matching, Number(latitude), Number(longitude));
    return res.json(sorted.map(({ record, distanceKm: km }) => ({
      hospital: hospitalResponse(record),
      distanceKm: Number(km.toFixed(2))
    })));
  } catch (error) {
    return next(error);
  }
}

async function dispatchEmergency(emergency) {
  const specialty = emergency.requiredSpecialty;
  const hospitals = await Hospital.find({
    status: 'active',
    availableBeds: { $gt: 0 },
    $or: [
      { specialties: { $regex: new RegExp(`^${escapeRegex(specialty)}$`, 'i') } },
      { specialties: { $regex: /^general$/i } }
    ]
  });
  const nearestHospital = nearestByLocation(hospitals, emergency.latitude, emergency.longitude)[0];
  if (!nearestHospital) {
    throw Object.assign(new Error('No suitable active hospital with available beds was found.'), { status: 409 });
  }

  const availableAmbulances = await Ambulance.find({ status: 'available' });
  const nearestAmbulances = nearestByLocation(availableAmbulances, emergency.latitude, emergency.longitude);
  if (!nearestAmbulances.length) {
    throw Object.assign(new Error('No available ambulance was found.'), { status: 409 });
  }

  const claimedEmergency = await Emergency.findOneAndUpdate(
    { _id: emergency._id, status: 'requested' },
    { status: 'dispatching' },
    { returnDocument: 'after' }
  );
  if (!claimedEmergency) {
    throw Object.assign(new Error('This emergency is already being dispatched or is no longer waiting.'), { status: 409 });
  }

  let assignedAmbulance = null;
  let trip;
  try {
    for (const candidate of nearestAmbulances) {
      assignedAmbulance = await Ambulance.findOneAndUpdate(
        { _id: candidate.record._id, status: 'available' },
        { status: 'on_trip' },
        { returnDocument: 'after' }
      );
      if (assignedAmbulance) break;
    }
    if (!assignedAmbulance) {
      throw Object.assign(new Error('No available ambulance was found; fleet status changed during dispatch.'), { status: 409 });
    }
    trip = await Trip.create({
      emergency: claimedEmergency._id,
      ambulance: assignedAmbulance._id,
      hospital: nearestHospital.record._id,
      patientName: claimedEmergency.patientName,
      patientCondition: claimedEmergency.patientCondition,
      priority: claimedEmergency.priority,
      pickupLatitude: claimedEmergency.latitude,
      pickupLongitude: claimedEmergency.longitude,
      distanceKm: Number(distanceKm(
        claimedEmergency.latitude, claimedEmergency.longitude,
        nearestHospital.record.latitude, nearestHospital.record.longitude
      ).toFixed(2)),
      etaMinutes: Math.max(3, Math.round(distanceKm(
        claimedEmergency.latitude, claimedEmergency.longitude,
        nearestHospital.record.latitude, nearestHospital.record.longitude
      ) * 3))
    });
    claimedEmergency.status = 'dispatched';
    claimedEmergency.ambulance = assignedAmbulance._id;
    claimedEmergency.hospital = nearestHospital.record._id;
    await claimedEmergency.save();
  } catch (error) {
    if (trip) await Trip.findByIdAndDelete(trip._id);
    if (assignedAmbulance) {
      await Ambulance.findByIdAndUpdate(assignedAmbulance._id, { status: 'available' });
    }
    await Emergency.findByIdAndUpdate(claimedEmergency._id, {
      status: 'requested', ambulance: null, hospital: null
    });
    throw error;
  }

  const populatedTrip = await Trip.findById(trip._id).populate('ambulance').populate('hospital');
  return {
    trip: tripResponse(populatedTrip),
    ambulance: ambulanceResponse(assignedAmbulance),
    hospital: hospitalResponse(nearestHospital.record)
  };
}

async function dispatchExistingEmergency(req, res, next) {
  try {
    const emergency = await Emergency.findById(req.params.id);
    if (!emergency) return res.status(404).json({ error: 'Emergency request not found.' });
    if (emergency.status !== 'requested') {
      return res.status(409).json({ error: 'This emergency is not waiting for dispatch.' });
    }
    return res.status(201).json(await dispatchEmergency(emergency));
  } catch (error) {
    return next(error);
  }
}

async function legacyDispatch(req, res, next) {
  try {
    const input = emergencyInput(req.body, true);
    if (!input.priority) return res.status(400).json({ error: 'Priority must be critical, high, medium or low.' });
    const emergency = await Emergency.create(input);
    return res.status(201).json(await dispatchEmergency(emergency));
  } catch (error) {
    return next(error);
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  createEmergency, listEmergencies, getEmergency, suitableHospitals,
  dispatchExistingEmergency, legacyDispatch
};
