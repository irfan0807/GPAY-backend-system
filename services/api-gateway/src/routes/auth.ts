import { Router } from 'express';
import { authenticateToken, generateTokens } from '@shared/middleware/auth';
import { authRateLimiter } from '@shared/middleware/rateLimiter';
import { User } from '@shared/database/models/User';
import { logger } from '@shared/utils/logger';
import { validateRequest } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  phone: Joi.string().required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  password: Joi.string().min(8).required(),
});

router.post('/login', authRateLimiter, validateRequest(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    const tokens = generateTokens({
      id: user._id,
      email: user.email,
      role: 'user',
    });

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    logger.info(`User logged in: ${user.email}`);

    res.json({
      user: user.toJSON(),
      ...tokens,
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/register', authRateLimiter, validateRequest(registerSchema), async (req, res) => {
  try {
    const { email, phone, firstName, lastName, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const user = new User({
      email,
      phone,
      firstName,
      lastName,
      password,
    });

    await user.save();

    const tokens = generateTokens({
      id: user._id,
      email: user.email,
      role: 'user',
    });

    logger.info(`User registered: ${user.email}`);

    res.status(201).json({
      user: user.toJSON(),
      ...tokens,
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: user.toJSON() });
  } catch (error) {
    logger.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // In a real implementation, you would invalidate the token
    // For now, we'll just return success
    logger.info(`User logged out: ${req.user?.email}`);
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as authRouter };