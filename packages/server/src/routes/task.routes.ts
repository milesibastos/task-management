/**
 * Task Routes
 * Defines all RESTful API endpoints for task management
 */

import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getTaskStats
} from '../controllers/task.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import {
  validateRequest,
  validateUUID,
  createTaskSchema,
  updateTaskSchema,
  queryParamsSchema,
  sanitizeInput
} from '../middleware/validation.middleware';

const router = Router();

// Apply authentication to all task routes
router.use(authenticateToken);

// Apply input sanitization to all routes
router.use(sanitizeInput);

/**
 * @route   GET /api/tasks/stats
 * @desc    Get database statistics
 * @access  Private
 */
router.get('/stats', getTaskStats);

/**
 * @route   GET /api/tasks
 * @desc    Get all tasks for authenticated user with optional filtering
 * @access  Private
 * @params  ?status=pending&limit=10&offset=0
 */
router.get(
  '/',
  validateRequest(queryParamsSchema, 'query'),
  getTasks
);

/**
 * @route   POST /api/tasks
 * @desc    Create a new task
 * @access  Private
 * @body    { title, description?, status? }
 */
router.post(
  '/',
  validateRequest(createTaskSchema, 'body'),
  createTask
);

/**
 * @route   GET /api/tasks/:id
 * @desc    Get a specific task by ID
 * @access  Private
 */
router.get(
  '/:id',
  validateUUID('id'),
  getTaskById
);

/**
 * @route   PUT /api/tasks/:id
 * @desc    Update a task
 * @access  Private
 * @body    { title?, description?, status? }
 */
router.put(
  '/:id',
  validateUUID('id'),
  validateRequest(updateTaskSchema, 'body'),
  updateTask
);

/**
 * @route   DELETE /api/tasks/:id
 * @desc    Delete a task
 * @access  Private
 */
router.delete(
  '/:id',
  validateUUID('id'),
  deleteTask
);

export default router;
