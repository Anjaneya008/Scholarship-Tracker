const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { protect } = require('./middleware/authMiddleware');
const { requireOnboarded } = require('./middleware/onboardingMiddleware');

const app = express();

app.use(cors({ origin: env.clientUrl }));
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'Scholarship Tracker API is running' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/public', require('./routes/publicRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
// Students must finish the sign-up questions before using anything else
app.use(
  ['/api/sources', '/api/scholarships', '/api/applications', '/api/documents', '/api/notifications', '/api/chat', '/api/admin'],
  protect,
  requireOnboarded
);
app.use('/api/sources', require('./routes/sourceRoutes'));
app.use('/api/scholarships', require('./routes/scholarshipRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;