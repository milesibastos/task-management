/**
 * Task Management API - End-to-End Tests
 */

/// <reference types="jest" />
import axios from 'axios';

// Configure Axios
axios.defaults.baseURL = 'http://localhost:3333';

// Helper function to safely handle axios errors
function getAxiosError(error: unknown): { status: number; data: any } {
  if (axios.isAxiosError(error) && error.response) {
    return {
      status: error.response.status,
      data: error.response.data
    };
  }
  throw error;
}

describe('Task Management API E2E Tests', () => {
  let authToken: string;
  let userId: string;
  let testTaskId: string;

  const testUser = {
    email: 'test-user@example.com'
  };

  const testTask = {
    title: 'E2E Test Task',
    description: 'This is a test task created during E2E testing',
    status: 'pending' as const
  };

  describe('System Health and Info Endpoints', () => {
    it('should return system health status', async () => {
      const response = await axios.get('/health');
      
      expect(response.status).toBe(200);
      expect(response.data.success).toBe(true);
      expect(response.data.message).toContain('Task Management API is healthy');
      expect(response.data).toHaveProperty('timestamp');
    });

    it('should return API information', async () => {
      const response = await axios.get('/api');
      
      expect(response.status).toBe(200);
      expect(response.data.message).toContain('Welcome to Task Management API');
      expect(response.data).toHaveProperty('version');
    });

    it('should return auth service health', async () => {
      const response = await axios.get('/api/auth/health');
      
      expect(response.status).toBe(200);
      expect(response.data.success).toBe(true);
    });
  });

  describe('Authentication Endpoints', () => {
    it('should successfully login with valid email', async () => {
      const response = await axios.post('/api/auth/login', testUser);
      
      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('token');
      expect(response.data).toHaveProperty('user');
      expect(response.data.user.email).toBe(testUser.email);
      
      authToken = response.data.token;
      userId = response.data.user.userId;
      
      expect(authToken).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    });

    it('should reject login with invalid email format', async () => {
      try {
        await axios.post('/api/auth/login', { email: 'invalid-email' });
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(400);
        expect(error.data.error).toBe('Validation failed');
      }
    });

    it('should reject login without email', async () => {
      try {
        await axios.post('/api/auth/login', {});
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(400);
        expect(error.data.error).toBe('Validation failed');
      }
    });
  });

  describe('Task CRUD Operations', () => {
    beforeAll(() => {
      expect(authToken).toBeDefined();
      expect(userId).toBeDefined();
    });

    describe('CREATE Task', () => {
      it('should create a new task with valid data', async () => {
        const response = await axios.post(
          '/api/tasks',
          testTask,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(201);
        expect(response.data.success).toBe(true);
        expect(response.data.data).toMatchObject({
          title: testTask.title,
          description: testTask.description,
          status: testTask.status,
          userId: userId
        });
        expect(response.data.data).toHaveProperty('id');

        testTaskId = response.data.data.id;
      });

      it('should create task with minimal data', async () => {
        const minimalTask = { title: 'Minimal Test Task' };
        const response = await axios.post(
          '/api/tasks',
          minimalTask,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(201);
        expect(response.data.success).toBe(true);
        expect(response.data.data.title).toBe(minimalTask.title);
        expect(response.data.data.status).toBe('pending');
      });

      it('should reject task creation without authentication', async () => {
        try {
          await axios.post('/api/tasks', testTask);
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(401);
          expect(error.data.error).toBe('Access token required');
        }
      });

      it('should reject task creation with empty title', async () => {
        try {
          await axios.post(
            '/api/tasks',
            { title: '', description: 'Valid description' },
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(400);
          expect(error.data.error).toBe('Validation failed');
        }
      });

      it('should reject task creation with invalid status', async () => {
        try {
          await axios.post(
            '/api/tasks',
            { title: 'Valid title', status: 'invalid-status' },
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(400);
          expect(error.data.error).toBe('Validation failed');
        }
      });
    });

    describe('READ Tasks', () => {
      it('should get all tasks for authenticated user', async () => {
        const response = await axios.get(
          '/api/tasks',
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
        expect(Array.isArray(response.data.data)).toBe(true);
        expect(response.data.data.length).toBeGreaterThan(0);
        
        response.data.data.forEach((task: any) => {
          expect(task.userId).toBe(userId);
        });
      });

      it('should get tasks with status filter', async () => {
        const response = await axios.get(
          '/api/tasks?status=pending',
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
        
        response.data.data.forEach((task: any) => {
          expect(task.status).toBe('pending');
        });
      });

      it('should get specific task by ID', async () => {
        const response = await axios.get(
          `/api/tasks/${testTaskId}`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
        expect(response.data.data.id).toBe(testTaskId);
        expect(response.data.data.userId).toBe(userId);
      });

      it('should reject getting tasks without authentication', async () => {
        try {
          await axios.get('/api/tasks');
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(401);
          expect(error.data.error).toBe('Access token required');
        }
      });

      it('should return 404 for non-existent task', async () => {
        const fakeTaskId = '12345678-1234-4567-8901-123456789012';
        try {
          await axios.get(
            `/api/tasks/${fakeTaskId}`,
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(404);
          expect(error.data.error).toBe('Task not found');
        }
      });

      it('should reject invalid UUID format', async () => {
        try {
          await axios.get(
            '/api/tasks/invalid-uuid',
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(400);
          expect(error.data.error).toBe('Invalid UUID');
        }
      });
    });

    describe('UPDATE Task', () => {
      it('should update task with valid data', async () => {
        const updateData = {
          title: 'Updated E2E Test Task',
          status: 'in-progress' as const
        };

        const response = await axios.put(
          `/api/tasks/${testTaskId}`,
          updateData,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
        expect(response.data.data.title).toBe(updateData.title);
        expect(response.data.data.status).toBe(updateData.status);
      });

      it('should update only specified fields', async () => {
        const partialUpdate = { description: 'Updated description only' };

        const response = await axios.put(
          `/api/tasks/${testTaskId}`,
          partialUpdate,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
        expect(response.data.data.description).toBe(partialUpdate.description);
      });

      it('should reject update without authentication', async () => {
        try {
          await axios.put(`/api/tasks/${testTaskId}`, { title: 'Unauthorized update' });
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(401);
          expect(error.data.error).toBe('Access token required');
        }
      });

      it('should reject update with empty payload', async () => {
        try {
          await axios.put(
            `/api/tasks/${testTaskId}`,
            {},
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(400);
          expect(error.data.error).toBe('Validation failed');
        }
      });

      it('should return 404 for updating non-existent task', async () => {
        const fakeTaskId = '12345678-1234-4567-8901-123456789012';
        try {
          await axios.put(
            `/api/tasks/${fakeTaskId}`,
            { title: 'Update non-existent' },
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(404);
          expect(error.data.error).toBe('Task not found');
        }
      });
    });

    describe('DELETE Task', () => {
      let taskToDeleteId: string;

      beforeAll(async () => {
        const response = await axios.post(
          '/api/tasks',
          { title: 'Task to be deleted' },
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        taskToDeleteId = response.data.data.id;
      });

      it('should delete existing task', async () => {
        const response = await axios.delete(
          `/api/tasks/${taskToDeleteId}`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );

        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
      });

      it('should verify task is actually deleted', async () => {
        try {
          await axios.get(
            `/api/tasks/${taskToDeleteId}`,
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(404);
          expect(error.data.error).toBe('Task not found');
        }
      });

      it('should reject deletion without authentication', async () => {
        try {
          await axios.delete(`/api/tasks/${testTaskId}`);
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(401);
          expect(error.data.error).toBe('Access token required');
        }
      });

      it('should return 404 for deleting non-existent task', async () => {
        const fakeTaskId = '12345678-1234-4567-8901-123456789012';
        try {
          await axios.delete(
            `/api/tasks/${fakeTaskId}`,
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          fail('Should have thrown an error');
        } catch (err) {
          const error = getAxiosError(err);
          expect(error.status).toBe(404);
          expect(error.data.error).toBe('Task not found');
        }
      });
    });
  });

  describe('Task Statistics', () => {
    it('should get task statistics', async () => {
      const response = await axios.get(
        '/api/tasks/stats',
        { headers: { Authorization: `Bearer ${authToken}` } }
      );

      expect(response.status).toBe(200);
      expect(response.data.success).toBe(true);
      expect(response.data.data).toHaveProperty('totalTasks');
      expect(response.data.data).toHaveProperty('tasksByStatus');
      expect(response.data.data).toHaveProperty('totalUsers');
    });

    it('should reject stats request without authentication', async () => {
      try {
        await axios.get('/api/tasks/stats');
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(401);
        expect(error.data.error).toBe('Access token required');
      }
    });
  });

  describe('Security and Error Handling', () => {
    it('should reject invalid JWT token', async () => {
      try {
        await axios.get('/api/tasks', {
          headers: { Authorization: 'Bearer invalid-token' }
        });
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(403);
        expect(error.data.error).toBe('Invalid token');
      }
    });

    it('should reject malformed Authorization header', async () => {
      try {
        await axios.get('/api/tasks', {
          headers: { Authorization: 'InvalidFormat' }
        });
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(401);
        expect(error.data.error).toBe('Access token required');
      }
    });

    it('should return 404 for non-existent endpoints', async () => {
      try {
        await axios.get('/api/non-existent-endpoint');
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(404);
        expect(error.data.error).toBe('Endpoint not found');
      }
    });

    it('should handle XSS attempts in task data', async () => {
      const xssPayload = {
        title: '<script>alert("xss")</script>',
        description: '<img src="x" onerror="alert(1)">'
      };

      const response = await axios.post(
        '/api/tasks',
        xssPayload,
        { headers: { Authorization: `Bearer ${authToken}` } }
      );

      expect(response.status).toBe(201);
      expect(response.data.success).toBe(true);
      // XSS should be sanitized
      expect(response.data.data.title).not.toContain('<script>');
      expect(response.data.data.description).not.toContain('<img');
    });
  });

  describe('Data Isolation Between Users', () => {
    let secondUserToken: string;
    let secondUserTaskId: string;

    beforeAll(async () => {
      const secondUser = { email: 'second-user@example.com' };
      const loginResponse = await axios.post('/api/auth/login', secondUser);
      secondUserToken = loginResponse.data.token;

      const taskResponse = await axios.post(
        '/api/tasks',
        { title: 'Second user task' },
        { headers: { Authorization: `Bearer ${secondUserToken}` } }
      );
      secondUserTaskId = taskResponse.data.data.id;
    });

    it('should not allow user to access another users tasks', async () => {
      try {
        await axios.get(
          `/api/tasks/${secondUserTaskId}`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(403);
        expect(error.data.error).toBe('Forbidden');
      }
    });

    it('should not allow user to update another users tasks', async () => {
      try {
        await axios.put(
          `/api/tasks/${secondUserTaskId}`,
          { title: 'Unauthorized update' },
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(403);
        expect(error.data.error).toBe('Forbidden');
      }
    });

    it('should not allow user to delete another users tasks', async () => {
      try {
        await axios.delete(
          `/api/tasks/${secondUserTaskId}`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        fail('Should have thrown an error');
      } catch (err) {
        const error = getAxiosError(err);
        expect(error.status).toBe(403);
        expect(error.data.error).toBe('Forbidden');
      }
    });

    it('should only return tasks owned by authenticated user', async () => {
      const response = await axios.get(
        '/api/tasks',
        { headers: { Authorization: `Bearer ${authToken}` } }
      );

      expect(response.status).toBe(200);
      expect(response.data.success).toBe(true);
      
      response.data.data.forEach((task: any) => {
        expect(task.userId).toBe(userId);
        expect(task.id).not.toBe(secondUserTaskId);
      });
    });
  });
});