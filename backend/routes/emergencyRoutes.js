const express = require('express');
const { body, param, query } = require('express-validator');
const controller = require('../controllers/emergencyController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();
const dispatchers = [authenticate, authorize('admin', 'ambulance_operator')];

function normalizeEmergency(req, _res, next) {
  const value = req.body;
  value.patientCondition = value.patientCondition || value.condition;
  value.requiredSpecialty = value.requiredSpecialty || value.condition;
  value.latitude = value.latitude ?? value.patientLat;
  value.longitude = value.longitude ?? value.patientLng;
  if (value.priority) value.priority = value.priority.toLowerCase();
  next();
}

const emergencyFields = [
  body('patientName').trim().notEmpty().withMessage('Patient name is required.').isLength({ max: 120 }),
  body('contactNumber').trim().notEmpty().withMessage('Contact number is required.').isLength({ max: 30 }),
  body('patientCondition').trim().notEmpty().withMessage('Patient condition is required.').isLength({ max: 500 }),
  body('requiredSpecialty').trim().notEmpty().withMessage('Required specialty is required.').isLength({ max: 100 }),
  body('priority').isIn(['critical', 'high', 'medium', 'low']),
  body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required.').isLength({ max: 300 }),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180.').toFloat()
];

router.get('/suitable-hospitals', [
  query('latitude').isFloat({ min: -90, max: 90 }).toFloat(),
  query('longitude').isFloat({ min: -180, max: 180 }).toFloat(),
  query('specialty').trim().notEmpty()
], validateRequest, controller.suitableHospitals);
router.get('/', authenticate, authorize('admin', 'ambulance_operator'), controller.listEmergencies);
router.post('/', normalizeEmergency, emergencyFields, validateRequest, controller.createEmergency);
router.get('/:id', authenticate, authorize('admin', 'ambulance_operator'), [
  param('id').isMongoId()
], validateRequest, controller.getEmergency);
router.post('/:id/dispatch', dispatchers, [
  param('id').isMongoId()
], validateRequest, controller.dispatchExistingEmergency);

module.exports = router;
