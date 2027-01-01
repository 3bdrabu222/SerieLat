import express from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { roleMiddleware } from '../middlewares/roleMiddleware.js';
import {
  getProfile,
  updateProfile,
  getAllUsers,
  deleteUser,
  changePassword,
  deleteAccount
} from '../controllers/userController.js';
import { getProgress, saveProgress } from '../controllers/progressController.js';
import { getAlerts, saveAlerts, sendSample } from '../controllers/alertsController.js';
import { getVisits } from '../controllers/visitController.js';

const router = express.Router();

// Protected routes (authenticated users only)
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.post('/change-password', authMiddleware, changePassword);
router.delete('/delete-account', authMiddleware, deleteAccount);
router.get('/progress', authMiddleware, getProgress);
router.put('/progress', authMiddleware, saveProgress);
router.get('/alerts', authMiddleware, getAlerts);
router.put('/alerts', authMiddleware, saveAlerts);
router.post('/alerts/sample', authMiddleware, sendSample);

// Admin only routes
router.get('/admin/visits', authMiddleware, roleMiddleware('admin'), getVisits);
router.get('/admin/users', authMiddleware, roleMiddleware('admin'), getAllUsers);
router.delete('/admin/users/:id', authMiddleware, roleMiddleware('admin'), deleteUser);

export default router;
