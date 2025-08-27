/**
 * Task Controller
 * Handles all CRUD operations for tasks with proper error handling and logging
 */

import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Task, TaskStatus, CreateTaskRequest, UpdateTaskRequest, TaskQueryParams } from '../types/task.types';
import { taskDataStore } from '../services/taskDataStore';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

/**
 * Create a new task
 * POST /api/tasks
 */
export async function createTask(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { title, description = '', status = TaskStatus.PENDING } = req.body as CreateTaskRequest;
    
    if (!req.user?.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const userId = req.user.userId;

    const newTask: Task = {
      id: uuidv4(),
      userId,
      title,
      description,
      status,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const createdTask = taskDataStore.createTask(newTask);

    res.status(201).json({
      success: true,
      data: createdTask,
      message: 'Task created successfully'
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create task'
    });
  }
}

/**
 * Get all tasks for the authenticated user
 * GET /api/tasks?status=pending&limit=10&offset=0
 */
export async function getTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { status, limit = 50, offset = 0 } = req.query as TaskQueryParams;
    
    if (!req.user?.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const userId = req.user.userId;

    const tasks = taskDataStore.getTasksByUser(userId, status, Number(limit), Number(offset));

    res.json({
      success: true,
      data: tasks,
      pagination: {
        limit: Number(limit),
        offset: Number(offset),
        total: tasks.length
      },
      message: 'Tasks retrieved successfully'
    });
  } catch (error) {
    console.error('Error retrieving tasks:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve tasks'
    });
  }
}

/**
 * Get a specific task by ID
 * GET /api/tasks/:id
 */
export async function getTaskById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    
    if (!req.user?.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const userId = req.user.userId;

    const task = taskDataStore.getTaskById(id);

    if (!task) {
      res.status(404).json({
        error: 'Task not found',
        message: `Task with ID ${id} does not exist`
      });
      return;
    }

    // Check ownership
    if (task.userId !== userId) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to access this task'
      });
      return;
    }

    res.json({
      success: true,
      data: task,
      message: 'Task retrieved successfully'
    });
  } catch (error) {
    console.error('Error retrieving task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve task'
    });
  }
}

/**
 * Update a task
 * PUT /api/tasks/:id
 */
export async function updateTask(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const updates = req.body as UpdateTaskRequest;
    
    if (!req.user?.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const userId = req.user.userId;

    // Check if task exists and user owns it
    const existingTask = taskDataStore.getTaskById(id);
    if (!existingTask) {
      res.status(404).json({
        error: 'Task not found',
        message: `Task with ID ${id} does not exist`
      });
      return;
    }

    if (existingTask.userId !== userId) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this task'
      });
      return;
    }

    const updatedTask = taskDataStore.updateTask(id, updates);

    if (!updatedTask) {
      res.status(500).json({
        error: 'Update failed',
        message: 'Failed to update task'
      });
      return;
    }

    res.json({
      success: true,
      data: updatedTask,
      message: 'Task updated successfully'
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update task'
    });
  }
}

/**
 * Delete a task
 * DELETE /api/tasks/:id
 */
export async function deleteTask(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    
    if (!req.user?.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const userId = req.user.userId;

    // Check if task exists and user owns it
    const existingTask = taskDataStore.getTaskById(id);
    if (!existingTask) {
      res.status(404).json({
        error: 'Task not found',
        message: `Task with ID ${id} does not exist`
      });
      return;
    }

    if (existingTask.userId !== userId) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to delete this task'
      });
      return;
    }

    const deleted = taskDataStore.deleteTask(id);

    if (!deleted) {
      res.status(500).json({
        error: 'Delete failed',
        message: 'Failed to delete task'
      });
      return;
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete task'
    });
  }
}

/**
 * Get database statistics (for monitoring and health checks)
 * GET /api/tasks/stats
 */
export async function getTaskStats(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const stats = taskDataStore.getStats();
    
    res.json({
      success: true,
      data: stats,
      message: 'Statistics retrieved successfully'
    });
  } catch (error) {
    console.error('Error retrieving stats:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve statistics'
    });
  }
}
