const Hospital = require('../models/Hospital');
const { hospitalResponse } = require('../utils/responses');
const { nearestByLocation } = require('../utils/location');

async function listHospitals(_req, res, next) {
  try {
    const hospitals = await Hospital.find().sort({ name: 1 });
    return res.json(hospitals.map(hospitalResponse));
  } catch (error) {
    return next(error);
  }
}

async function getHospital(req, res, next) {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ error: 'Hospital not found.' });
    return res.json(hospitalResponse(hospital));
  } catch (error) {
    return next(error);
  }
}

async function createHospital(req, res, next) {
  try {
    const hospital = await Hospital.create(req.body);
    return res.status(201).json(hospitalResponse(hospital));
  } catch (error) {
    return next(error);
  }
}

async function updateHospital(req, res, next) {
  try {
    const hospital = await Hospital.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after', runValidators: true
    });
    if (!hospital) return res.status(404).json({ error: 'Hospital not found.' });
    return res.json(hospitalResponse(hospital));
  } catch (error) {
    return next(error);
  }
}

async function updateBeds(req, res, next) {
  try {
    const hospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { availableBeds: req.body.availableBeds },
      { returnDocument: 'after', runValidators: true }
    );
    if (!hospital) return res.status(404).json({ error: 'Hospital not found.' });
    return res.json(hospitalResponse(hospital));
  } catch (error) {
    return next(error);
  }
}

async function deleteHospital(req, res, next) {
  try {
    const hospital = await Hospital.findByIdAndDelete(req.params.id);
    if (!hospital) return res.status(404).json({ error: 'Hospital not found.' });
    return res.json({ message: 'Hospital deleted.' });
  } catch (error) {
    return next(error);
  }
}

async function nearestHospital(req, res, next) {
  try {
    const { latitude, longitude, specialty } = req.query;
    const hospitals = await Hospital.find({
      status: 'active',
      availableBeds: { $gt: 0 },
      $or: [
        { specialties: { $regex: new RegExp(`^${escapeRegex(specialty)}$`, 'i') } },
        { specialties: { $regex: /^general$/i } }
      ]
    });
    const nearest = nearestByLocation(hospitals, Number(latitude), Number(longitude))[0];
    if (!nearest) return res.status(404).json({ error: 'No suitable hospital with available beds was found.' });
    return res.json({ hospital: hospitalResponse(nearest.record), distanceKm: Number(nearest.distanceKm.toFixed(2)) });
  } catch (error) {
    return next(error);
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  listHospitals, getHospital, createHospital, updateHospital,
  updateBeds, deleteHospital, nearestHospital
};
