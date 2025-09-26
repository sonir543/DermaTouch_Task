# Demo Login Troubleshooting Guide

## Quick Fix Commands

### 1. Complete Setup (Recommended)
```bash
# Install dependencies
npm install

# Run complete setup
npm run setup

# Start server
npm run dev

# Test login (in another terminal)
npm run test-login
```

### 2. Manual Setup Steps

#### Step 1: Create Environment File
Create `.env` file in backend directory:
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=demo-super-secret-jwt-key-for-development-only
JWT_EXPIRES_IN=24h
FRONTEND_URL=http://localhost:3000
```

#### Step 2: Create Demo User
```bash
node add-demo-user.js
```

#### Step 3: Start Server
```bash
npm run dev
```

#### Step 4: Test Login
```bash
npm run test-login
```

## Common Issues and Solutions

### Issue 1: "JWT_SECRET is not configured"
**Error**: `Server configuration error`
**Solution**: 
1. Create `.env` file with JWT_SECRET
2. Restart the server

### Issue 2: "Invalid email or password"
**Error**: Login returns 401
**Solutions**:
1. Check if demo user exists:
   ```bash
   node add-demo-user.js
   ```
2. Verify credentials:
   - Email: `demo@example.com`
   - Password: `password123`

### Issue 3: "Database connection failed"
**Error**: SQLite database issues
**Solutions**:
1. Delete `database.sqlite` file
2. Restart server (database will be recreated)
3. Run setup script: `npm run setup`

### Issue 4: "Token expired" or "Invalid token"
**Error**: Authentication middleware issues
**Solutions**:
1. Check JWT_SECRET in `.env` file
2. Ensure server is running with correct environment
3. Try logging in again

### Issue 5: Server not starting
**Error**: Port already in use or other startup issues
**Solutions**:
1. Check if port 3000 is available
2. Kill existing processes: `lsof -ti:3000 | xargs kill -9`
3. Try different port in `.env` file

## Testing the Login API

### Manual Testing with curl
```bash
# Test login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}'

# Test protected endpoint (replace TOKEN with actual token)
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer TOKEN"
```

### Expected Login Response
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "email": "demo@example.com",
      "full_name": "Demo User",
      "phone": "555-0123"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## Debugging Steps

### 1. Check Server Logs
Look for these log messages:
- `Connected to SQLite database`
- `Demo user created successfully`
- `Server is running on port 3000`
- `Login attempt for email: demo@example.com`

### 2. Verify Database
```bash
# Check if database file exists
ls -la database.sqlite

# Check database contents (optional)
sqlite3 database.sqlite "SELECT * FROM users WHERE email='demo@example.com';"
```

### 3. Test Individual Components
```bash
# Test database connection
node -e "const {database} = require('./config/database'); database.connect().then(() => console.log('DB OK')).catch(console.error)"

# Test demo user creation
node add-demo-user.js

# Test server startup
node server.js
```

## Environment Variables

Required environment variables:
- `JWT_SECRET`: Secret key for JWT token signing
- `JWT_EXPIRES_IN`: Token expiration time (default: 24h)
- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)

## API Endpoints

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile (requires token)
- `PUT /api/auth/profile` - Update user profile (requires token)
- `POST /api/auth/logout` - User logout (requires token)

### Health Check
- `GET /api/health` - Server health check

## Support

If issues persist:
1. Check server logs for error messages
2. Verify all environment variables are set
3. Ensure database file exists and is accessible
4. Test with the provided test script: `npm run test-login`
