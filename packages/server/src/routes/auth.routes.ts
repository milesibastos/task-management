/**
 * Authentication Routes
 * Handles user authentication and token management
 */

import { Router } from 'express';
import { mockLogin } from '../middleware/auth.middleware';
import { validateRequest, sanitizeInput } from '../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// Apply input sanitization
router.use(sanitizeInput);

// Login schema validation
const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    })
});

/**
 * @route   POST /api/auth/login
 * @desc    Mock login to get JWT token
 * @access  Public
 * @body    { email }
 */
router.post(
  '/login',
  validateRequest(loginSchema, 'body'),
  mockLogin
);

/**
 * @route   GET /api/auth/health
 * @desc    Health check for auth service
 * @access  Public
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Authentication service is healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;
