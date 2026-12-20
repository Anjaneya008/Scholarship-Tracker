const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { startScheduler } = require('./jobs/checkSourcesJob');
const { startReminderScheduler } = require('./jobs/reminderJob');

(async () => {
  await connectDB();
  app.listen(env.port, () => console.log(`Server running on http://localhost:${env.port}`));
  startScheduler();
  startReminderScheduler();
})().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});