/**
 * JWT Authentication Middleware
 * 
 * Security Considerations:
 * - Use strong JWT secrets (store in environment variables)
 * - Implement token rotation for long-lived sessions
 * - Add rate limiting to prevent brute force attacks
 * - Consider implementing refresh tokens for better security
 * - In production, use proper secret management (AWS Secrets Manager, Azure Key Vault)
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWTPayload, AuthUser } from '../types/task.types';

// Extend Express Request to include user
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

/**
 * Generate a JWT token for a user
 */
export function generateToken(userId: string, email?: string): string {
  const payload: JWTPayload = {
    userId,
    email
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as string });
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

/**
 * Middleware to authenticate requests using JWT
 */
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    res.status(401).json({ 
      error: 'Access token required',
      message: 'Please provide a valid Bearer token in the Authorization header'
    });
    return;
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(403).json({ 
      error: 'Invalid token',
      message: 'The provided token is invalid or expired'
    });
    return;
  }

  req.user = {
    userId: decoded.userId,
    email: decoded.email
  };

  next();
}

/**
 * Mock login endpoint for demonstration (In production, implement proper authentication)
 */
export function mockLogin(req: Request, res: Response): void {
  const { email } = req.body;
  
  if (!email) {
    res.status(400).json({ error: 'Email is required' });
    return;
  }

  // In production, verify user credentials against database
  const userId = generateMockUserId(email);
  const token = generateToken(userId, email);

  res.json({
    token,
    user: {
      userId,
      email
    },
    expiresIn: JWT_EXPIRES_IN
  });
}

/**
 * Generate a consistent mock user ID based on email (for demo purposes)
 */
function generateMockUserId(email: string): string {
  // In production, this would be a real UUID from your user database
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(email).digest('hex').substring(0, 8) + '-mock-user-id';
}
