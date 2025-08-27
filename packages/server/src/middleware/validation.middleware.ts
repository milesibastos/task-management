/**
 * Validation Middleware using Joi
 * 
 * Security Considerations:
 * - Input sanitization to prevent injection attacks
 * - Schema validation to ensure data integrity
 * - Length limits to prevent DoS attacks
 * - XSS protection through HTML escaping
 */

import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { TaskStatus } from '../types/task.types';

// Validation schemas
export const createTaskSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.empty': 'Title cannot be empty',
      'string.max': 'Title cannot exceed 200 characters',
      'any.required': 'Title is required'
    }),
  description: Joi.string()
    .trim()
    .max(1000)
    .allow('')
    .default('')
    .messages({
      'string.max': 'Description cannot exceed 1000 characters'
    }),
  status: Joi.string()
    .valid(...Object.values(TaskStatus))
    .default(TaskStatus.PENDING)
    .messages({
      'any.only': `Status must be one of: ${Object.values(TaskStatus).join(', ')}`
    })
});

export const updateTaskSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .messages({
      'string.empty': 'Title cannot be empty',
      'string.max': 'Title cannot exceed 200 characters'
    }),
  description: Joi.string()
    .trim()
    .max(1000)
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 1000 characters'
    }),
  status: Joi.string()
    .valid(...Object.values(TaskStatus))
    .messages({
      'any.only': `Status must be one of: ${Object.values(TaskStatus).join(', ')}`
    })
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});

export const queryParamsSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(TaskStatus))
    .optional()
    .messages({
      'any.only': `Status must be one of: ${Object.values(TaskStatus).join(', ')}`
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(50)
    .messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  offset: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .messages({
      'number.min': 'Offset cannot be negative'
    })
});

export const uuidSchema = Joi.string()
  .pattern(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
  .required()
  .messages({
    'string.pattern.base': 'Invalid UUID format',
    'any.required': 'ID is required'
  });

/**
 * Middleware factory for request validation
 */
export function validateRequest(schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      res.status(400).json({
        error: 'Validation failed',
        details: validationErrors
      });
      return;
    }

    // Replace the request property with the validated and sanitized value
    req[property] = value;
    next();
  };
}

/**
 * Middleware to validate UUID in path parameters
 */
export function validateUUID(paramName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = uuidSchema.validate(req.params[paramName]);
    
    if (error) {
      res.status(400).json({
        error: 'Invalid UUID',
        message: `Parameter '${paramName}' must be a valid UUID`
      });
      return;
    }
    
    next();
  };
}

/**
 * Security middleware for XSS protection and HTML escaping
 */
export function sanitizeInput(req: Request, res: Response, next: NextFunction): void {
  if (req.body) {
    req.body = sanitizeObject(req.body) as typeof req.body;
  }
  if (req.query) {
    req.query = sanitizeObject(req.query) as typeof req.query;
  }
  next();
}

function sanitizeObject(obj: unknown): unknown {
  if (typeof obj === 'string') {
    return obj
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .trim();
  }
  if (typeof obj === 'object' && obj !== null) {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
  }
  return obj;
}
