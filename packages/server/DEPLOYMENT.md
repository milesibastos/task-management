# Production Deployment Guide

This guide covers deploying the Task Management API to production with scalability, security, and reliability considerations.

## 🚀 Deployment Options

### 1. AWS Deployment

#### Using AWS ECS (Recommended)

```yaml
# docker-compose.yml for local testing
version: '3.8'
services:
  api:
    build: .
    ports:
      - "3333:3333"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
      - PORT=3333
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3333/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy application code
COPY dist/ ./dist/

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3333/health || exit 1

CMD ["node", "dist/main.js"]
```

#### Terraform Configuration

```hcl
# main.tf
provider "aws" {
  region = var.aws_region
}

# ECS Cluster
resource "aws_ecs_cluster" "task_api_cluster" {
  name = "task-management-api"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Environment = var.environment
    Project     = "task-management"
  }
}

# Application Load Balancer
resource "aws_lb" "api_lb" {
  name               = "task-api-lb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.lb_sg.id]
  subnets            = var.public_subnet_ids

  enable_deletion_protection = var.environment == "production"

  tags = {
    Environment = var.environment
  }
}

# ECS Service
resource "aws_ecs_service" "api_service" {
  name            = "task-api-service"
  cluster         = aws_ecs_cluster.task_api_cluster.id
  task_definition = aws_ecs_task_definition.api_task.arn
  desired_count   = var.desired_capacity

  deployment_configuration {
    maximum_percent         = 200
    minimum_healthy_percent = 100
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api_tg.arn
    container_name   = "task-api"
    container_port   = 3333
  }

  depends_on = [aws_lb_listener.api_listener]
}

# Auto Scaling
resource "aws_appautoscaling_target" "api_scaling_target" {
  max_capacity       = 10
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.task_api_cluster.name}/${aws_ecs_service.api_service.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "api_scaling_policy" {
  name               = "task-api-scaling-policy"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api_scaling_target.resource_id
  scalable_dimension = aws_appautoscaling_target.api_scaling_target.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api_scaling_target.service_namespace

  target_tracking_scaling_policy_configuration {
    target_value = 70.0

    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
  }
}
```

### 2. Kubernetes Deployment

```yaml
# k8s-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: task-api
  labels:
    app: task-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: task-api
  template:
    metadata:
      labels:
        app: task-api
    spec:
      containers:
      - name: task-api
        image: your-registry/task-api:latest
        ports:
        - containerPort: 3333
        env:
        - name: NODE_ENV
          value: "production"
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: jwt-secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3333
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3333
          initialDelaySeconds: 5
          periodSeconds: 5

---
apiVersion: v1
kind: Service
metadata:
  name: task-api-service
spec:
  selector:
    app: task-api
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3333
  type: LoadBalancer

---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: task-api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: task-api
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

## 🔒 Security Configuration

### Environment Variables

```bash
# Production environment variables
NODE_ENV=production
PORT=3333

# Security
JWT_SECRET=your-256-bit-secret-key-from-secrets-manager
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=your-refresh-token-secret

# Database (when migrating from in-memory)
DATABASE_URL=mongodb://your-atlas-cluster/taskmanagement
REDIS_URL=redis://your-elasticache-cluster:6379

# Monitoring
LOG_LEVEL=info
SENTRY_DSN=your-sentry-dsn
```

### AWS Secrets Manager Integration

```typescript
// src/config/secrets.ts
import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const secretsClient = new SecretsManagerClient({ region: process.env.AWS_REGION });

export async function getSecret(secretName: string): Promise<string> {
  try {
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await secretsClient.send(command);
    return response.SecretString || '';
  } catch (error) {
    console.error(`Failed to retrieve secret ${secretName}:`, error);
    throw error;
  }
}
```

## 📊 Monitoring & Observability

### CloudWatch Integration

```typescript
// src/middleware/logging.middleware.ts
import { CloudWatchLogsClient, PutLogEventsCommand } from "@aws-sdk/client-cloudwatch-logs";

export function setupCloudWatchLogging() {
  const cloudWatchLogs = new CloudWatchLogsClient({ region: process.env.AWS_REGION });
  
  // Configure Winston with CloudWatch transport
  // Implementation details...
}
```

### Application Metrics

```typescript
// src/middleware/metrics.middleware.ts
import { CloudWatchClient, PutMetricDataCommand } from "@aws-sdk/client-cloudwatch";

export function trackApiMetrics() {
  // Track response times, error rates, request counts
  // Implementation details...
}
```

## 📡 CI/CD Pipeline

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  AWS_REGION: us-east-1
  ECR_REPOSITORY: task-management-api

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Run linting
        run: npm run lint
      
      - name: Type checking
        run: npm run typecheck

  build-and-deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}
      
      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build and push Docker image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG .
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG
      
      - name: Deploy to ECS
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          IMAGE_TAG: ${{ github.sha }}
        run: |
          aws ecs update-service \
            --cluster task-management-api \
            --service task-api-service \
            --force-new-deployment
```

## 🗄️ Database Migration Strategy

### From In-Memory to Production Database

```typescript
// Migration strategy for replacing in-memory store

// 1. MongoDB Implementation
export class MongoTaskDataStore implements TaskDataStore {
  private collection: Collection<Task>;
  
  constructor(db: Db) {
    this.collection = db.collection('tasks');
    
    // Create indexes for performance
    this.collection.createIndex({ userId: 1, status: 1 });
    this.collection.createIndex({ userId: 1, updatedAt: -1 });
  }
  
  async createTask(task: Task): Promise<Task> {
    await this.collection.insertOne(task);
    return task;
  }
  
  // Implement other methods...
}

// 2. DynamoDB Implementation
export class DynamoDBTaskDataStore implements TaskDataStore {
  private dynamodb: DynamoDBClient;
  private tableName: string;
  
  constructor() {
    this.dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION });
    this.tableName = process.env.DYNAMODB_TABLE_NAME || 'tasks';
  }
  
  // Implement methods using DynamoDB operations...
}
```

## 🚦 Performance Optimization

### Caching Strategy

```typescript
// Redis caching implementation
export class CachedTaskDataStore implements TaskDataStore {
  constructor(
    private dataStore: TaskDataStore,
    private cache: Redis
  ) {}
  
  async getTasksByUser(userId: string, status?: TaskStatus): Promise<Task[]> {
    const cacheKey = `tasks:${userId}:${status || 'all'}`;
    
    // Try cache first
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
    
    // Fallback to database
    const tasks = await this.dataStore.getTasksByUser(userId, status);
    
    // Cache for 5 minutes
    await this.cache.setex(cacheKey, 300, JSON.stringify(tasks));
    
    return tasks;
  }
}
```

## 🔍 Health Checks & Monitoring

### Advanced Health Checks

```typescript
// src/routes/health.routes.ts
app.get('/health/detailed', async (req, res) => {
  const healthChecks = {
    database: await checkDatabaseHealth(),
    cache: await checkCacheHealth(),
    external_apis: await checkExternalAPIs(),
    memory: process.memoryUsage(),
    uptime: process.uptime()
  };
  
  const isHealthy = Object.values(healthChecks).every(check => 
    typeof check === 'object' ? check.status === 'healthy' : true
  );
  
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    checks: healthChecks
  });
});
```

## 📈 Scaling Considerations

1. **Horizontal Scaling**: Use load balancers and multiple instances
2. **Database Scaling**: Implement read replicas and sharding
3. **Caching**: Add Redis for session storage and query caching
4. **CDN**: Use CloudFront for static assets
5. **API Gateway**: Implement rate limiting and request transformation
6. **Microservices**: Consider splitting into smaller services as the application grows

## 🛡️ Security Checklist

- [ ] Use HTTPS in production
- [ ] Implement rate limiting
- [ ] Add request signing for sensitive operations
- [ ] Use WAF for DDoS protection
- [ ] Implement proper CORS policies
- [ ] Add input validation and sanitization
- [ ] Use secure headers (helmet.js)
- [ ] Implement audit logging
- [ ] Regular security scanning
- [ ] Keep dependencies updated
