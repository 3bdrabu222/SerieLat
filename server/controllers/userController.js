import { User } from '../models/User.js';
import { Favorite } from '../models/Favorite.js';
import { WatchLater } from '../models/WatchLater.js';
import { ShowProgress } from '../models/ShowProgress.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { duplicateProblem, normalizeUsername, publicUser, usernameProblem } from '../services/accountService.js';
import bcrypt from 'bcryptjs';

// Get user profile (authenticated users)
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: { ...publicUser(user), createdAt: user.createdAt }
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

    if (!name || name.length > 60) {
      return res.status(400).json({ message: 'Name must be 1 to 60 characters' });
    }

    // Left out means unchanged; a username can be changed but not removed
    const changes = { name };
    if (req.body.username !== undefined) {
      changes.username = normalizeUsername(req.body.username);
      const problem = await usernameProblem(changes.username, req.user.id);
      if (problem) {
        return res.status(400).json({ message: problem });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      changes,
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'Profile updated successfully',
      user: publicUser(user)
    });
  } catch (err) {
    const duplicate = duplicateProblem(err);
    if (duplicate) return res.status(400).json({ message: duplicate });
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Get all users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    
    res.json({
      count: users.length,
      users: users.map(user => ({
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }))
    });
  } catch (err) {
    console.error('Get all users error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Delete user
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (id === req.user.id.toString()) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete all user-related data
    await Promise.all([
      Favorite.deleteMany({ user: id }),
      WatchLater.deleteMany({ user: id }),
      ShowProgress.deleteMany({ user: id }),
      RefreshToken.deleteMany({ user: id })
    ]);

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Change password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    // Get user with password
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    
    await user.save();

    // Sign out every other device, in case the old password was known to someone else
    await RefreshToken.deleteMany({ user: user._id, token: { $ne: req.cookies?.refreshToken } });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete own account
export const deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;

    // Delete user
    const user = await User.findByIdAndDelete(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete all user-related data
    await Promise.all([
      Favorite.deleteMany({ user: userId }),
      WatchLater.deleteMany({ user: userId }),
      ShowProgress.deleteMany({ user: userId }),
      RefreshToken.deleteMany({ user: userId })
    ]);

    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
