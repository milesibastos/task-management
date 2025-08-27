/**
 * Task Management System Types
 * Defines the core data structures for the task management API
 */

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed'
}

export interface Task {
  id: string; // UUID
  userId: string; // UUID
  title: string;
  description: string;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  status?: TaskStatus;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
}

export interface TaskQueryParams {
  status?: TaskStatus;
  limit?: number;
  offset?: number;
}

export interface AuthUser {
  userId: string;
  email?: string;
}

// JWT Payload interface
export interface JWTPayload {
  userId: string;
  email?: string;
  iat?: number;
  exp?: number;
}
