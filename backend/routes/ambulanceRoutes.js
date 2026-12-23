const express = require('express');
const { body, param } = require('express-validator');
const controller = require('../controllers/ambulanceController');
const { authenticate, authenticateIfPresent, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();
const operators = [authenticate, authorize('admin', 'ambulance_operator')];

function normalizeAmbulance(req, _res, next) {
  const value = req.body;
  value.ambulanceNumber = value.ambulanceNumber ?? value.vehicleNo;
  value.driverName = value.driverName ?? value.driver;
  value.phoneNumber = value.phoneNumber ?? value.phone ?? '';
  value.latitude = value.latitude ?? value.lat;
  value.longitude = value.longitude ?? value.lng;
  if (value.status) {
    const status = value.status.toLowerCase().replace(/\s+/g, '_');
    value.status = status === 'on_trip' ? 'on_trip' : status;
  }
  next();
}

const ambulanceFields = [
  body('ambulanceNumber').trim().notEmpty().withMessage('Ambulance number is required.').isLength({ max: 40 }),
  body('driverName').trim().notEmpty().withMessage('Driver name is required.').isLength({ max: 100 }),
  body('phoneNumber').optional().isString().isLength({ max: 30 }),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180.').toFloat(),
  body('status').optional().isIn(['available', 'maintenance'])
];

router.get('/', authenticateIfPresent, controller.listAmbulances);
router.post('/', operators, normalizeAmbulance, ambulanceFields, validateRequest, controller.createAmbulance);
router.put('/:id', operators, normalizeAmbulance, [
  param('id').isMongoId(), ...ambulanceFields
], validateRequest, controller.updateAmbulance);
router.patch('/:id', operators, normalizeAmbulance, [
  param('id').isMongoId(),
  body('status').isIn(['available', 'maintenance']).withMessage('Status must be available or maintenance.')
], validateRequest, controller.updateAvailability);
router.patch('/:id/availability', operators, normalizeAmbulance, [
  param('id').isMongoId(),
  body('status').isIn(['available', 'maintenance']).withMessage('Status must be available or maintenance.')
], validateRequest, controller.updateAvailability);
router.delete('/:id', operators, [param('id').isMongoId()], validateRequest, controller.deleteAmbulance);

module.exports = router;
