import jwt from 'jsonwebtoken';
import User from '../models/User.js';

let warnedFallback = false;
export const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production');
  }
  if (!warnedFallback) {
    warnedFallback = true;
    console.warn('[SECURITY WARNING] JWT_SECRET is not set. Using ephemeral dev fallback secret — set JWT_SECRET in .env.');
  }
  return 'dev_only_insecure_fallback_change_me';
};

export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, account no longer exists' });
      }
      if (!req.user.isActive) {
        return res.status(403).json({ message: 'User is blocked by admin' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token' });
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'Admin') {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as admin' });
};

export const teacherOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === 'Teacher' || req.user.role === 'Admin')) {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized' });
};
