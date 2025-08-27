/**
 * In-Memory Data Store for Task Management
 * 
 * Scalability Considerations:
 * - In production, this would be replaced with a distributed database like MongoDB, DynamoDB, or PostgreSQL
 * - For distributed systems, consider database sharding by userId for horizontal scaling
 * - Implement read replicas for query optimization
 * - Use caching layers (Redis) for frequently accessed data
 * - Consider event sourcing for audit trails and data consistency
 */

import { Task, TaskStatus } from '../types/task.types';

export class TaskDataStore {
  private tasks: Map<string, Task> = new Map();
  private userTasksIndex: Map<string, Set<string>> = new Map(); // userId -> Set of taskIds
  private statusIndex: Map<TaskStatus, Set<string>> = new Map(); // status -> Set of taskIds

  constructor() {
    // Initialize status index
    Object.values(TaskStatus).forEach(status => {
      this.statusIndex.set(status, new Set());
    });
  }

  /**
   * Create a new task
   */
  createTask(task: Task): Task {
    this.tasks.set(task.id, task);
    
    // Update indexes for efficient querying
    if (!this.userTasksIndex.has(task.userId)) {
      this.userTasksIndex.set(task.userId, new Set());
    }
    const userTasks = this.userTasksIndex.get(task.userId);
    const statusTasks = this.statusIndex.get(task.status);
    
    if (userTasks) {
      userTasks.add(task.id);
    }
    if (statusTasks) {
      statusTasks.add(task.id);
    }
    
    return task;
  }

  /**
   * Get task by ID
   */
  getTaskById(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  /**
   * Get all tasks for a user with optional filtering
   */
  getTasksByUser(userId: string, status?: TaskStatus, limit = 50, offset = 0): Task[] {
    const userTaskIds = this.userTasksIndex.get(userId);
    if (!userTaskIds) {
      return [];
    }

    let taskIds = Array.from(userTaskIds);

    // Filter by status if provided
    if (status) {
      const statusTaskIds = this.statusIndex.get(status);
      if (!statusTaskIds) {
        return [];
      }
      taskIds = taskIds.filter(id => statusTaskIds.has(id));
    }

    // Apply pagination
    const paginatedIds = taskIds
      .sort((a, b) => {
        const taskA = this.tasks.get(a);
        const taskB = this.tasks.get(b);
        if (!taskA || !taskB) return 0;
        return taskB.updatedAt.getTime() - taskA.updatedAt.getTime(); // Most recent first
      })
      .slice(offset, offset + limit);

    return paginatedIds
      .map(id => this.tasks.get(id))
      .filter((task): task is Task => task !== undefined);
  }

  /**
   * Update a task
   */
  updateTask(taskId: string, updates: Partial<Task>): Task | null {
    const existingTask = this.tasks.get(taskId);
    if (!existingTask) {
      return null;
    }

    const oldStatus = existingTask.status;
    const updatedTask = {
      ...existingTask,
      ...updates,
      id: taskId, // Ensure ID cannot be changed
      userId: existingTask.userId, // Ensure userId cannot be changed
      updatedAt: new Date()
    };

    this.tasks.set(taskId, updatedTask);

    // Update status index if status changed
    if (updates.status && updates.status !== oldStatus) {
      const oldStatusTasks = this.statusIndex.get(oldStatus);
      const newStatusTasks = this.statusIndex.get(updates.status);
      
      if (oldStatusTasks) {
        oldStatusTasks.delete(taskId);
      }
      if (newStatusTasks) {
        newStatusTasks.add(taskId);
      }
    }

    return updatedTask;
  }

  /**
   * Delete a task
   */
  deleteTask(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    if (!task) {
      return false;
    }

    // Remove from all indexes
    this.tasks.delete(taskId);
    this.userTasksIndex.get(task.userId)?.delete(taskId);
    this.statusIndex.get(task.status)?.delete(taskId);

    return true;
  }

  /**
   * Check if a task belongs to a user (for authorization)
   */
  isTaskOwnedByUser(taskId: string, userId: string): boolean {
    const task = this.tasks.get(taskId);
    return task?.userId === userId;
  }

  /**
   * Get database statistics (for monitoring)
   */
  getStats() {
    return {
      totalTasks: this.tasks.size,
      tasksByStatus: Object.fromEntries(
        Array.from(this.statusIndex.entries()).map(([status, taskIds]) => [status, taskIds.size])
      ),
      totalUsers: this.userTasksIndex.size
    };
  }
}

// Singleton instance
export const taskDataStore = new TaskDataStore();
