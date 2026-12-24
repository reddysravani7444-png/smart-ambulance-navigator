const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const ambulanceRoutes = require('./routes/ambulanceRoutes');
const emergencyRoutes = require('./routes/emergencyRoutes');
const tripRoutes = require('./routes/tripRoutes');
const emergencyController = require('./controllers/emergencyController');
const dashboardController = require('./controllers/dashboardController');
const { authenticate, authenticateIfPresent, authorize } = require('./middleware/authMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : true;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/api/health', (_req, res) => res.json({
  ok: true,
  service: 'Smart Ambulance Navigator API',
  database: 'MongoDB'
}));
app.get('/api/dashboard', authenticateIfPresent, dashboardController.dashboard);
app.use('/api/auth', authRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/ambulances', ambulanceRoutes);
app.use('/api/emergencies', emergencyRoutes);
app.use('/api/trips', tripRoutes);
app.post('/api/dispatch', authenticate, authorize('admin', 'ambulance_operator'), emergencyController.legacyDispatch);
app.use(notFound);
app.use(errorHandler);

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET in backend/.env to a random secret of at least 32 characters.');
  }
  await connectDB();
  const port = process.env.PORT || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Smart Ambulance Navigator running on port ${port}`);
    console.log(`Local: http://localhost:${port}`);
  });
}

if (require.main === module) {
  startServer().catch(error => {
    console.error('Unable to start Smart Ambulance Navigator:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
