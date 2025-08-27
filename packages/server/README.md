# Task Management API

A scalable, secure RESTful API service for task management built with Node.js, TypeScript, and Express.

## Features

- ✅ **CRUD Operations**: Complete task management functionality
- 🔐 **JWT Authentication**: Secure token-based authentication
- ✅ **Input Validation**: Comprehensive request validation using Joi
- 🛡️ **Security**: XSS protection, input sanitization, CORS support
- 📊 **Monitoring**: Health checks and statistics endpoints
- 🚀 **Scalable Architecture**: Designed for distributed systems

## Quick Start

### Prerequisites

- Node.js (v14+)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start the development server
npm run serve
```

The API will be available at `http://localhost:3333`

## API Endpoints

### Authentication

#### Login (Mock)
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "12345678-mock-user-id",
    "email": "user@example.com"
  },
  "expiresIn": "1h"
}
```

### Tasks

All task endpoints require authentication via Bearer token:
```http
Authorization: Bearer YOUR_JWT_TOKEN
```

#### Create Task
```http
POST /api/tasks
Content-Type: application/json

{
  "title": "Complete project documentation",
  "description": "Write comprehensive API documentation",
  "status": "pending"
}
```

#### Get All Tasks
```http
GET /api/tasks?status=pending&limit=10&offset=0
```

#### Get Task by ID
```http
GET /api/tasks/:id
```

#### Update Task
```http
PUT /api/tasks/:id
Content-Type: application/json

{
  "title": "Updated task title",
  "status": "in-progress"
}
```

#### Delete Task
```http
DELETE /api/tasks/:id
```

#### Get Statistics
```http
GET /api/tasks/stats
```

## Task Schema

```typescript
interface Task {
  id: string;           // UUID
  userId: string;       // UUID
  title: string;        // 1-200 characters
  description: string;  // 0-1000 characters
  status: 'pending' | 'in-progress' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}
```

## Error Handling

The API returns structured error responses:

```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "title",
      "message": "Title is required",
      "value": ""
    }
  ]
}
```

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Comprehensive schema validation using Joi
- **Input Sanitization**: XSS protection and HTML escaping
- **CORS Protection**: Configurable cross-origin resource sharing
- **Rate Limiting**: Ready for API Gateway integration
- **Error Handling**: Secure error messages without information leakage

## Health Checks

```http
GET /health
```

Returns system health status and statistics.

## Development

### Project Structure

```
src/
├── controllers/       # Business logic
├── middleware/        # Authentication, validation, security
├── routes/           # API route definitions
├── services/         # Data layer and business services
├── types/            # TypeScript type definitions
└── main.ts          # Application entry point
```

### Environment Variables

```bash
# Server Configuration
PORT=3333
NODE_ENV=development

# Security
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=1h

# CORS
CORS_ORIGIN=http://localhost:4200
```

## Testing

Use tools like Postman, curl, or any HTTP client to test the API:

```bash
# Get JWT token
curl -X POST http://localhost:3333/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'

# Create a task
curl -X POST http://localhost:3333/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"title":"Test task","description":"Test description"}'
```

## Production Considerations

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed production deployment guidelines.
