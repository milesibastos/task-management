/**
 * Task Management API Server
 * 
 * Scalability & Distributed System Considerations:
 * 
 * 1. LOAD BALANCING:
 *    - Use Application Load Balancer (ALB) in AWS or Azure Load Balancer
 *    - Implement health checks for automatic instance management
 *    - Consider sticky sessions if needed, but design for stateless operations
 * 
 * 2. HORIZONTAL SCALING:
 *    - Deploy multiple instances behind load balancer
 *    - Use container orchestration (Kubernetes, ECS, AKS)
 *    - Implement auto-scaling based on CPU/memory metrics
 * 
 * 3. DATA CONSISTENCY:
 *    - Replace in-memory store with distributed database (MongoDB Atlas, DynamoDB)
 *    - Implement database connection pooling
 *    - Use read replicas for query optimization
 *    - Consider eventual consistency for non-critical operations
 * 
 * 4. FAULT TOLERANCE:
 *    - Implement circuit breaker pattern for external dependencies
 *    - Add retry logic with exponential backoff
 *    - Use message queues (SQS, Service Bus) for asynchronous processing
 *    - Implement graceful degradation
 * 
 * 5. CACHING:
 *    - Add Redis for session storage and frequently accessed data
 *    - Implement CDN for static assets
 *    - Use application-level caching for expensive operations
 * 
 * 6. MONITORING & OBSERVABILITY:
 *    - Implement structured logging (Winston, Bunyan)
 *    - Add metrics collection (Prometheus, CloudWatch)
 *    - Set up distributed tracing (Jaeger, X-Ray)
 *    - Configure alerting for critical failures
 * 
 * 7. SECURITY AT SCALE:
 *    - Use API Gateway for rate limiting and DDoS protection
 *    - Implement WAF (Web Application Firewall)
 *    - Use secrets management (AWS Secrets Manager, Azure Key Vault)
 *    - Add request signing and payload encryption for sensitive data
 */

import express from 'express';
import cors from 'cors';
import * as path from 'path';

// Import routes
import taskRoutes from './routes/task.routes';
import authRoutes from './routes/auth.routes';

const app = express();

// Security middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static assets
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Task Management API is healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Welcome endpoint
app.get('/api', (req, res) => {
  res.json({ 
    message: 'Welcome to Task Management API!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      tasks: '/api/tasks',
      health: '/health'
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `The requested endpoint ${req.originalUrl} does not exist`
  });
});

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: 'An unexpected error occurred'
  });
});

const port = process.env.PORT || 3333;
const server = app.listen(port, () => {
  console.log(`🚀 Task Management API listening at http://localhost:${port}`);
  console.log(`📚 API Documentation available at http://localhost:${port}/api`);
  console.log(`🔍 Health check available at http://localhost:${port}/health`);
});

server.on('error', console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

export default app;
