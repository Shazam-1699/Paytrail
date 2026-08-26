import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { getUsage } from '../services/usage.js';
import { ApiError } from '../utils/ApiError.js';

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().trim().max(80).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export async function register(req, res) {
  const { email, password, name } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.badRequest('An account with that email already exists');
  }

  const user = await User.create({
    email,
    name,
    passwordHash: await User.hashPassword(password),
  });

  res.status(201).json({
    token: signToken(user),
    user: user.toPublicJSON(),
  });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  // Same message either way so the endpoint can't be used to enumerate accounts.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Incorrect email or password');
  }

  res.json({
    token: signToken(user),
    user: user.toPublicJSON(),
  });
}

export async function me(req, res) {
  res.json({
    user: req.user.toPublicJSON(),
    usage: await getUsage(req.user),
  });
}
