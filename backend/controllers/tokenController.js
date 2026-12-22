import crypto from 'crypto';
import Token from '../models/Token.js';

export const generateTokens = async (req, res) => {
  const { count, role, branch } = req.body;
  const parsedCount = Number(count);

  if (!branch) {
    return res.status(400).json({ message: 'Branch is required' });
  }
  if (!['Student', 'Teacher'].includes(role)) {
    return res.status(400).json({ message: 'Role must be Student or Teacher' });
  }
  if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 100) {
    return res.status(400).json({ message: 'Count must be an integer between 1 and 100' });
  }

  try {
    const tokens = [];
    const prefix = role === 'Student' ? 'TMAS' : 'TMA';

    for (let i = 0; i < parsedCount; i++) {
      const uniqueString = crypto.randomBytes(4).toString('hex').toUpperCase();
      tokens.push({
        code: `${prefix}-${uniqueString}`,
        role,
        branch
      });
    }

    const createdTokens = await Token.insertMany(tokens);
    return res.status(201).json(createdTokens);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getTokens = async (req, res) => {
  try {
    const tokens = await Token.find().sort({ createdAt: -1 }).populate('assignedUser', 'name');
    return res.json(tokens);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteToken = async (req, res) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ message: 'Token not found' });

    await token.deleteOne();
    return res.json({ message: 'Token removed' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
