import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Token from '../models/Token.js';
import { getJwtSecret } from '../middleware/authMiddleware.js';

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), { expiresIn: '30d' });
};

export const registerUser = async (req, res) => {
  const { name, password, tokenCode, role, branch, faceEncodingId } = req.body;
  try {
    if (!name || !password || !tokenCode || !role) {
      return res.status(400).json({ message: 'name, password, tokenCode, and role are required' });
    }
    if (!['Student', 'Teacher'].includes(role)) {
      return res.status(403).json({ message: 'Self-registration is only permitted for Student or Teacher roles' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const validToken = await Token.findOne({ code: String(tokenCode).trim() });
    if (!validToken) {
      return res.status(400).json({ message: 'Invalid token code. Please use an admin-generated token.' });
    }
    if (validToken.isUsed) {
      return res.status(400).json({ message: 'This token has already been used.' });
    }
    if (validToken.role !== role) {
      return res.status(400).json({ message: `This token is designated for a ${validToken.role}, not a ${role}.` });
    }
    if (validToken.branch && branch && validToken.branch !== branch) {
      return res.status(400).json({ message: `This token is designated for the ${validToken.branch} branch.` });
    }

    const normalizedCode = validToken.code;
    const userExists = await User.findOne({ tokenCode: normalizedCode });
    if (userExists) return res.status(400).json({ message: 'User with this token already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: String(name).trim(),
      password: hashedPassword,
      role,
      tokenCode: normalizedCode,
      branch: validToken.branch || branch,
      faceEncodingId,
      hasFaceCaptured: !!faceEncodingId,
      isActive: true
    });

    validToken.isUsed = true;
    validToken.assignedUser = user._id;
    await validToken.save();

    res.status(201).json({
      _id: user._id,
      name: user.name,
      role: user.role,
      branch: user.branch,
      tokenCode: user.tokenCode,
      hasFaceCaptured: user.hasFaceCaptured,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const loginUser = async (req, res) => {
  const { tokenCode, password } = req.body;
  try {
    if (!tokenCode || !password) {
      return res.status(400).json({ message: 'tokenCode and password are required' });
    }

    const user = await User.findOne({ tokenCode: String(tokenCode).trim() });
    if (user && (await bcrypt.compare(password, user.password))) {
      if (!user.isActive) {
        return res.status(403).json({ message: 'Account blocked by admin' });
      }

      const payload = {
        _id: user._id,
        name: user.name,
        role: user.role,
        branch: user.branch,
        tokenCode: user.tokenCode,
        hasFaceCaptured: !!user.hasFaceCaptured,
        phone: user.phone || '',
        bio: user.bio || '',
        streakDays: user.streakDays || 0,
        token: generateToken(user._id)
      };

      // Backward compatibility for the existing web frontend face-auth flow.
      // Set INCLUDE_FACE_DESCRIPTOR=false once web verification moves server-side.
      if (process.env.INCLUDE_FACE_DESCRIPTOR !== 'false' && req.body.clientType !== 'mobile') {
        payload.faceEncodingId = user.faceEncodingId || null;
      }

      return res.json(payload);
    }
    return res.status(401).json({ message: 'Invalid token code or password' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -faceEncodingId');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, bio, avatarUrl } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (typeof name === 'string' && name.trim().length > 0) user.name = name.trim();
    if (typeof phone === 'string') user.phone = phone.trim().slice(0, 30);
    if (typeof bio === 'string') user.bio = bio.trim().slice(0, 400);
    if (typeof avatarUrl === 'string') user.avatarUrl = avatarUrl.trim().slice(0, 500);

    await user.save();
    return res.json({
      _id: user._id,
      name: user.name,
      role: user.role,
      branch: user.branch,
      tokenCode: user.tokenCode,
      phone: user.phone,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      streakDays: user.streakDays || 0,
      hasFaceCaptured: !!user.hasFaceCaptured
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const registerPushToken = async (req, res) => {
  try {
    const { pushToken } = req.body;
    if (!pushToken || typeof pushToken !== 'string') {
      return res.status(400).json({ message: 'pushToken is required' });
    }
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { pushTokens: pushToken.trim() }
    });
    return res.json({ message: 'Push token registered' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
