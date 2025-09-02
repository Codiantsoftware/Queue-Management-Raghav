# Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- Redis (optional - mock Redis is used by default in development)
- Git

## Redis Setup (Optional)
1. In the project root, locate the `Redis` folder
2. Cut and paste this folder to `C:\Program Files` or your preferred location
3. Open Command Prompt or PowerShell
4. Navigate to your Redis folder location:
   ```bash
   cd "C:\Program Files\Redis"
   ```
5. Start Redis server:
   ```bash
   redis-server.exe
   ```
6. Keep this window open to keep Redis running

## Setup Steps

### 1. Install Dependencies
From the project root in a terminal, run:
```bash
npm run install:all
```
This will install both backend and frontend dependencies.

### 2. Start the Application

#### Start Backend
In one terminal:
```bash
npm run dev
```
This will start the backend server on http://localhost:3001

#### Start Frontend
In another terminal:
```bash
npm run start:frontend
```
This will start the frontend on http://localhost:3000

### 3. Verify Setup
If everything is configured correctly, you should be able to:
- Access the frontend at http://localhost:3000
- See the backend health check at http://localhost:3001/health
- Create and manage jobs through the UI

## Available Scripts

- `npm run install:all` - Install all dependencies (backend + frontend)
- `npm run dev` - Start backend in development mode
- `npm run start:frontend` - Start frontend development server
- `npm run worker` - Start the job processing worker (optional)
- `npm run demo` - Run in demo mode with in-memory queue
- `npm test` - Run backend tests

## Development Features

- Hot reloading enabled for both frontend and backend
- Mock Redis used by default in development (can switch to real Redis if needed)
- In-memory job queue for easy development
- Real-time updates via Server-Sent Events (SSE)

Note: If you want to use real Redis instead of mock Redis:
1. Follow the Redis Setup steps above
2. In `config.env`, set `USE_MOCK_REDIS=false`
3. Restart the backend server

## Troubleshooting

### Common Issues

1. **Port Already in Use**
   - Make sure nothing else is running on ports 3000 and 3001
   - Check for other Node.js processes

2. **Dependencies Issues**
   - Try deleting node_modules and running `npm run install:all` again
   - Ensure you're using Node.js 18+

3. **Frontend Not Connecting to Backend**
   - Verify both servers are running
   - Check console for CORS errors
   - Ensure API_URL is correctly set

### Getting Help

If you encounter any issues:
1. Check the logs in the terminal
2. Review the browser console for errors
3. Ensure all prerequisites are met
4. Verify all services are running correctly

## Next Steps

Once the application is running:
1. Select a brand from the dropdown
2. Create a new job using the job creator
3. Watch real-time progress updates
4. Try different job types and operations
