import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return next(ApiError.unauthorized('Missing authentication token'));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user) {
      return next(ApiError.unauthorized('Account no longer exists'));
    }
    req.user = user;
    return next();
  } catch {
    return next(ApiError.unauthorized('Invalid or expired session'));
  }
}

export function requirePro(req, _res, next) {
  if (req.user.plan !== 'pro') {
    return next(ApiError.planLimit('This feature is available on the Pro plan', { upgrade: true }));
  }
  return next();
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}
