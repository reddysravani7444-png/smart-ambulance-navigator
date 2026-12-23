const express = require('express');
const { body, param, query } = require('express-validator');
const controller = require('../controllers/hospitalController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();
const adminOnly = [authenticate, authorize('admin')];

function normalizeHospital(req, _res, next) {
  const bodyValue = req.body;
  bodyValue.latitude = bodyValue.latitude ?? bodyValue.lat;
  bodyValue.longitude = bodyValue.longitude ?? bodyValue.lng;
  bodyValue.availableBeds = bodyValue.availableBeds ?? bodyValue.bedsAvailable;
  bodyValue.contactNumber = bodyValue.contactNumber ?? bodyValue.phone ?? '';
  bodyValue.address = bodyValue.address || 'Address not provided';
  if (typeof bodyValue.specialties === 'string') {
    bodyValue.specialties = bodyValue.specialties.split(',').map(value => value.trim()).filter(Boolean);
  }
  if (bodyValue.status) bodyValue.status = bodyValue.status.toLowerCase();
  next();
}

const hospitalFields = [
  body('name').trim().notEmpty().withMessage('Hospital name is required.').isLength({ max: 160 }),
  body('address').trim().notEmpty().withMessage('Address is required.').isLength({ max: 300 }),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180.').toFloat(),
  body('availableBeds').isInt({ min: 0 }).withMessage('Available beds must be a non-negative integer.').toInt(),
  body('specialties').isArray({ min: 1 }).withMessage('At least one specialty is required.'),
  body('specialties.*').isString().trim().notEmpty().withMessage('Each specialty must be a non-empty string.').isLength({ max: 100 }),
  body('contactNumber').optional().isString().isLength({ max: 30 }),
  body('status').optional().isIn(['active', 'inactive'])
];

router.get('/nearest', [
  query('latitude').isFloat({ min: -90, max: 90 }).toFloat(),
  query('longitude').isFloat({ min: -180, max: 180 }).toFloat(),
  query('specialty').trim().notEmpty()
], validateRequest, controller.nearestHospital);
router.get('/', controller.listHospitals);
router.get('/:id', [param('id').isMongoId()], validateRequest, controller.getHospital);
router.post('/', adminOnly, normalizeHospital, hospitalFields, validateRequest, controller.createHospital);
router.put('/:id', adminOnly, normalizeHospital, [
  param('id').isMongoId(), ...hospitalFields
], validateRequest, controller.updateHospital);
router.patch('/:id/beds', adminOnly, [
  param('id').isMongoId(),
  body('availableBeds').isInt({ min: 0 }).withMessage('Available beds must be a non-negative integer.').toInt()
], validateRequest, controller.updateBeds);
router.delete('/:id', adminOnly, [param('id').isMongoId()], validateRequest, controller.deleteHospital);

module.exports = router;
