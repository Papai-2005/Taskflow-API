# TaskFlow API

**A secure, modular RESTful Task Management API built with Node.js, Express.js, and MongoDB.**

TaskFlow API is a backend application that provides user authentication and task management functionality through RESTful endpoints. It supports secure user registration and login, JWT-based authentication, user-specific task ownership, task lifecycle management, input validation, pagination, filtering, searching, and centralized error handling.

The project follows a modular, layered architecture designed to maintain separation of concerns, improve maintainability, and make the application easier to extend.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Authentication](#authentication)
- [Task Management](#task-management)
- [Validation and Error Handling](#validation-and-error-handling)
- [Security](#security)
- [Testing](#testing)
- [Code Quality](#code-quality)
- [Graceful Shutdown](#graceful-shutdown)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Features

### Authentication and Authorization

- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected API endpoints.
- Authentication middleware.
- User-specific resource authorization.
- Prevention of unauthorized access to other users' tasks.

### Task Management

- Create, retrieve, update, and delete tasks.
- Task status management:
  - `pending`
  - `in_progress`
  - `completed`
- Task priority management:
  - `low`
  - `medium`
  - `high`
- Task ownership enforcement.
- Input validation for task operations.
- Support for task due dates.

### Data Retrieval

- Paginated task listing.
- Task filtering.
- Search functionality.
- Sorting support.
- Structured pagination metadata.

### Backend Engineering

- Modular, layered application architecture.
- Centralized error-handling middleware.
- Request validation using Zod.
- MongoDB integration using Mongoose.
- Structured application logging using Pino.
- Request ID handling.
- Health-check endpoint.
- Database readiness handling.
- Graceful server shutdown.

### Security and Reliability

- Helmet security headers.
- Configurable CORS.
- Rate limiting.
- Environment-based configuration.
- Secure password storage.
- JWT-protected routes.
- Consistent API response structure.

---

## Technology Stack

| Category | Technology |
|---|---|
| Runtime | Node.js |
| Backend Framework | Express.js 5 |
| Language | JavaScript (ES Modules) |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Hashing | bcryptjs |
| Validation | Zod |
| Security Headers | Helmet |
| CORS | cors |
| Rate Limiting | express-rate-limit |
| Logging | Pino |
| Testing | Jest |
| API Testing | Supertest |
| Linting | ESLint |
| Formatting | Prettier |
| Development | Nodemon |

---

## Architecture

TaskFlow API follows a modular, layered architecture.

The application separates routing, request handling, business logic, database operations, validation, and infrastructure configuration.

### Architectural Layers

- **Routes:** Define API endpoints and connect requests to their respective controllers.
- **Controllers:** Handle HTTP requests and responses.
- **Services:** Contain business logic and application operations.
- **Models:** Define MongoDB schemas and database interactions using Mongoose.
- **Middlewares:** Handle authentication, validation, authorization, rate limiting, and error processing.
- **Config:** Contains application configuration, database connection, and logging setup.
- **Utilities:** Provide reusable helper functions and shared application logic.
- **Tests:** Contain automated unit and integration tests.

### Request Lifecycle

```text
Client Request
      |
      v
Express Application
      |
      v
Security / Common Middleware
      |
      v
API Router
      |
      v
Authentication Middleware
      |
      v
Validation Middleware
      |
      v
Controller
      |
      v
Service Layer
      |
      v
Mongoose Model
      |
      v
MongoDB
      |
      v
Structured API Response
```

Errors are forwarded to centralized error-handling middleware to maintain consistent error responses.

---

## Prerequisites

Before running the application, ensure that the following are installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- [MongoDB](https://www.mongodb.com/)

A running MongoDB instance or an accessible MongoDB connection URI is required.

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Papai-2005/Taskflow-API.git
```

Navigate into the project directory:

```bash
cd taskflow-api
```

### 2. Install Dependencies

```bash
npm install
```

For a clean installation using the committed lockfile:

```bash
npm ci
```

### 3. Configure Environment Variables

Create a local `.env` file using the provided example:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Open `.env` and configure the required values.

See [Environment Configuration](#environment-configuration) for details.

### 4. Start MongoDB

Ensure that MongoDB is running and that the connection URI configured in `.env` is accessible.

### 5. Start the Application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The API runs on the configured port. The default development port is `5000`.

---

## Environment Configuration

The application uses environment variables to manage configuration and sensitive values.

Example `.env` configuration:

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://127.0.0.1:27017/taskflow

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1d

BCRYPT_SALT_ROUNDS=12

CLIENT_ORIGIN=http://localhost:3000

LOG_LEVEL=info
```

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | Server port |
| `MONGODB_URI` | MongoDB connection URI |
| `JWT_SECRET` | Secret used for JWT signing and verification |
| `JWT_EXPIRES_IN` | JWT expiration duration |
| `BCRYPT_SALT_ROUNDS` | Password hashing cost factor |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS |
| `LOG_LEVEL` | Application logging level |

**Important:**

- Use a strong, randomly generated JWT secret.
- Never commit `.env` or other files containing real credentials.
- Keep environment-specific configuration outside the source code.
- Use the example environment files as configuration templates.

---

## Running the Application

### Development

```bash
npm run dev
```

Nodemon automatically restarts the application when source files change.

### Production

```bash
npm start
```

### Health Check

The health endpoint can be used to verify the application's operational status:

```http
GET /api/v1/health
```

The response provides application health information, including service status, environment, database status, and uptime.

---

## API Documentation

**Base URL:**

```text
http://localhost:5000/api/v1
```

### Authentication Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| POST | `/auth/register` | Register a new user | Not required |
| POST | `/auth/login` | Authenticate an existing user | Not required |
| GET | `/auth/me` | Retrieve the authenticated user's information | Required |

### Task Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| POST | `/tasks` | Create a task | Required |
| GET | `/tasks` | Retrieve the authenticated user's tasks | Required |
| GET | `/tasks/:id` | Retrieve a specific task | Required |
| PATCH | `/tasks/:id` | Update a task | Required |
| DELETE | `/tasks/:id` | Delete a task | Required |

### Health Endpoint

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/health` | Check application health | Not required |

---

## Authentication

TaskFlow API uses JSON Web Tokens (JWT) to authenticate users and protect private endpoints.

### 1. Register a User

**Request:**

```http
POST /api/v1/auth/register
Content-Type: application/json
```

Example request body:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "StrongPassword123"
}
```

The application validates the input, hashes the password, and creates the user account.

### 2. Login

**Request:**

```http
POST /api/v1/auth/login
Content-Type: application/json
```

Example request body:

```json
{
  "email": "john@example.com",
  "password": "StrongPassword123"
}
```

On successful authentication, the API returns an access token.

### 3. Access Protected Endpoints

Include the returned JWT in the Authorization header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Protected endpoints use authentication middleware to verify the token and identify the authenticated user.

---

## Task Management

All task operations require a valid JWT.

### Create a Task

```http
POST /api/v1/tasks
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

Example request body:

```json
{
  "title": "Complete backend assessment",
  "description": "Finish the TaskFlow API project",
  "status": "pending",
  "priority": "high",
  "dueDate": "2027-01-15T12:00:00.000Z"
}
```

### Retrieve Tasks

```http
GET /api/v1/tasks
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The task listing endpoint supports pagination, filtering, searching, and sorting.

### Retrieve a Specific Task

```http
GET /api/v1/tasks/TASK_ID
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Update a Task

```http
PATCH /api/v1/tasks/TASK_ID
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

Example request body:

```json
{
  "status": "in_progress",
  "priority": "high"
}
```

### Delete a Task

```http
DELETE /api/v1/tasks/TASK_ID
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Task Ownership

Each task is associated with its owner.

The API enforces ownership checks so that authenticated users can only access and modify their own tasks.

Attempting to access another user's task is rejected by the authorization layer.

---

## Validation and Error Handling

TaskFlow API uses Zod to validate incoming request data.

Validation is applied to relevant request inputs to prevent invalid data from reaching the business logic or database layer.

The application also uses centralized error-handling middleware to process application errors and return consistent API responses.

Error scenarios handled include:

- Invalid request data.
- Missing required fields.
- Invalid email or password input.
- Duplicate user registration.
- Invalid or expired authentication tokens.
- Unauthorized requests.
- Invalid MongoDB ObjectIds.
- Requests for resources that do not exist.
- Attempts to access resources owned by another user.
- Database and internal server errors.
- Requests to undefined routes.

The API uses appropriate HTTP status codes to communicate the outcome of requests.

---

## Security

Security is implemented across multiple layers of the application.

### Authentication and Password Protection

- Passwords are hashed using bcryptjs.
- JWT is used for stateless authentication.
- Protected routes verify authentication before processing requests.

### Authorization

- Task ownership is checked before allowing access to protected resources.
- Users cannot access or modify tasks belonging to other users.

### Request Security

- Helmet provides security-related HTTP headers.
- CORS is configurable through environment variables.
- Rate limiting helps protect endpoints against excessive requests.
- Zod validates incoming data.
- Sensitive configuration is managed through environment variables.

---

## Testing

The project includes automated unit and integration tests using Jest and Supertest.

The test suite covers major application functionality, including:

- Database configuration.
- User authentication.
- Authentication middleware.
- Task CRUD operations.
- Task ownership and authorization.
- Request validation.
- Error handling.
- Rate limiting.
- Application behavior.

### Run All Tests

```bash
npm test
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

The coverage report is generated in the `coverage/` directory.

The generated coverage files are excluded from source control.

---

## Code Quality

The project uses ESLint and Prettier to maintain consistent code quality and formatting.

### Run ESLint

```bash
npm run lint
```

### Check Formatting

```bash
npx prettier --check .
```

### Format Source Files

```bash
npx prettier --write .
```

---

## Graceful Shutdown

The application includes graceful shutdown handling to manage server termination and database connection cleanup.

This helps prevent abrupt shutdown behavior and supports more reliable application lifecycle management.

---

## Future Improvements

Potential enhancements for future iterations include:

- API documentation using Swagger / OpenAPI.
- Docker-based application deployment.
- Refresh token implementation.
- Role-based access control.
- Automated CI/CD pipeline.
- Integration with a frontend task management application.
- Additional monitoring and observability.

---

## Author

**Gourab Kundu**

Backend Developer | Node.js | Express.js | MongoDB | PostgreSQL

- GitHub: [Papai-2005](https://github.com/Papai-2005)
- LinkedIn: [Gourab Kundu](https://www.linkedin.com/in/gourab-kundu-7985ab289/)
- Portfolio: [gourab-portfolio-azure.vercel.app](https://gourab-portfolio-azure.vercel.app)

---

## License

This project was developed as a backend development assessment project.

If a license is added to the repository, refer to the `LICENSE` file for the applicable terms.

