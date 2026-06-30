import express from 'express';
import dotenv from 'dotenv';
import authRoute from './routes/auth.js';
import hotelsRoute from './routes/hotels.js';
import roomsRoute from './routes/rooms.js';
import usersRoute from './routes/users.js';
import bookingsRoute from './routes/booking.js';
import commentRoute from './routes/comment.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';

dotenv.config();

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

const app = express();

// Middleware
app.use(cors({
  origin: CLIENT_URL,
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json());

// API routes
app.use('/api/auth', authRoute);
app.use('/api/hotels', hotelsRoute);
app.use('/api/rooms', roomsRoute);
app.use('/api/users', usersRoute);
app.use('/api/bookings', bookingsRoute);
app.use('/api/comments', commentRoute);

// Error handler
app.use((err, req, res, next) => {
  const statusError = err.status || 500;
  const messageError = err.message || 'Something is wrong';
  return res.status(statusError).json({
    success: false,
    status: statusError,
    message: messageError,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
});

// On Vercel the app is imported and invoked as a serverless function (VERCEL=1 is
// set there), so we must NOT bind a port. Locally we run a normal HTTP server.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8800;
  app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}`);
  });
}

export default app;
