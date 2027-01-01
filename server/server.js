import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { connectDB, dbReady, requireDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import favoritesRoutes from './routes/favoritesRoutes.js';
import watchLaterRoutes from './routes/watchLaterRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { useAlertLink } from './controllers/alertsController.js';
import { countVisit } from './controllers/visitController.js';
import { rateLimit } from './middlewares/rateLimit.js';
import { startAlerts } from './services/alertService.js';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Connect to MongoDB
connectDB();
startAlerts();

// Routes
app.use('/api/auth', requireDB, authRoutes);
app.use('/api/user', requireDB, userRoutes);
app.use('/api/favorites', requireDB, favoritesRoutes);
app.use('/api/watchlater', requireDB, watchLaterRoutes);
app.post('/api/alerts/link', requireDB, useAlertLink);
app.post('/api/visit', rateLimit({ windowMs: 60 * 1000, max: 60 }), requireDB, countVisit);
app.use('/api/chat', chatRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running', database: dbReady() ? 'up' : 'down' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
});
