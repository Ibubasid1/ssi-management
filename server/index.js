import express from 'express';
import pool from './db.js';
import signupRouter from './routes/signup.js';
import verifyRouter from './routes/verify.js';
import authRouter from './routes/auth.js';
import passwordResetRouter from './routes/passwordReset.js';
import changePasswordRouter from './routes/changePassword.js';
import eventsRouter from './routes/events.js';
import eventEditRouter from './routes/eventEdit.js';
import cancelRouter from './routes/cancel.js';
import registrationsRouter from './routes/registrations.js';
import scrum17MyRegistrationsRouter from './routes/scrum17MyRegistrations.js';
import scrum19PendingEventsRouter from './routes/scrum19PendingEvents.js';
import adminRouter from './routes/admin.js';
import attendeesRouter from './routes/attendees.js';
import adminRegistrationsRouter from './routes/adminRegistrations.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', db: err.message });
  }
});

app.use('/api/auth', signupRouter);
app.use('/api/auth', verifyRouter);
app.use('/api/auth', authRouter);
app.use('/api/auth', passwordResetRouter);
app.use('/api/auth', changePasswordRouter);
app.use('/api/events', eventsRouter);
app.use('/api/events', eventEditRouter);
app.use('/api/events', cancelRouter);
app.use('/api/events', attendeesRouter);
app.use('/api/registrations', registrationsRouter);
app.use('/api', scrum17MyRegistrationsRouter);
app.use('/api/admin', scrum19PendingEventsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/admin', adminRegistrationsRouter);

app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) return res.status(400).json({ code: 400, message: 'Invalid request body' });
  console.error(err);
  res.status(500).json({ code: 500, message: 'Something went wrong on our server' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});