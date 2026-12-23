const express = require('express');
const { param } = require('express-validator');
const controller = require('../controllers/tripController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();
router.use(authenticate, authorize('admin', 'ambulance_operator'));
router.get('/', controller.listTrips);
router.patch('/:id/complete', [param('id').isMongoId()], validateRequest, controller.completeTrip);

module.exports = router;
