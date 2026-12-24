const Ambulance = require('../models/Ambulance');
const { ambulanceResponse } = require('../utils/responses');

async function listAmbulances(req, res, next) {
  try {
    const ambulances = await Ambulance.find().sort({ ambulanceNumber: 1 });
    return res.json(ambulances.map(ambulance => ambulanceResponse(ambulance, Boolean(req.user))));
  } catch (error) {
    return next(error);
  }
}

async function createAmbulance(req, res, next) {
  try {
    const ambulance = await Ambulance.create(req.body);
    return res.status(201).json(ambulanceResponse(ambulance, true));
  } catch (error) {
    return next(error);
  }
}

async function updateAmbulance(req, res, next) {
  try {
    const filter = req.body.status
      ? { _id: req.params.id, status: { $in: ['available', 'maintenance'] } }
      : { _id: req.params.id };
    const ambulance = await Ambulance.findOneAndUpdate(filter, req.body, {
      returnDocument: 'after', runValidators: true
    });
    if (!ambulance) {
      const exists = await Ambulance.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        error: exists ? 'An ambulance on a trip cannot have its status changed.' : 'Ambulance not found.'
      });
    }
    return res.json(ambulanceResponse(ambulance, true));
  } catch (error) {
    return next(error);
  }
}

async function updateAvailability(req, res, next) {
  try {
    const ambulance = await Ambulance.findOneAndUpdate(
      { _id: req.params.id, status: { $in: ['available', 'maintenance'] } },
      { status: req.body.status },
      { returnDocument: 'after', runValidators: true }
    );
    if (!ambulance) {
      const exists = await Ambulance.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        error: exists ? 'An ambulance on a trip cannot have its availability changed.' : 'Ambulance not found.'
      });
    }
    return res.json(ambulanceResponse(ambulance, true));
  } catch (error) {
    return next(error);
  }
}

async function deleteAmbulance(req, res, next) {
  try {
    const ambulance = await Ambulance.findById(req.params.id);
    if (!ambulance) return res.status(404).json({ error: 'Ambulance not found.' });
    if (ambulance.status === 'on_trip') {
      return res.status(409).json({ error: 'An ambulance on a trip cannot be deleted.' });
    }
    await ambulance.deleteOne();
    return res.json({ message: 'Ambulance deleted.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listAmbulances, createAmbulance, updateAmbulance, updateAvailability, deleteAmbulance };
