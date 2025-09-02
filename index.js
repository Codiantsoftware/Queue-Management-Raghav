#!/usr/bin/env node

/**
 * AI Job Queue System
 * Main entry point for development
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting AI Job Queue System...\n');

// Function to run command
function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      ...options
    });

    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Command failed with code ${code}`));
      } else {
        resolve();
      }
    });

    child.on('error', reject);
  });
}

// Check if we should run specific component
const args = process.argv.slice(2);
const command = args[0];

async function main() {
  try {
    switch (command) {
      case 'backend':
        console.log('Starting backend server...');
        await runCommand('node', ['backend/server.js']);
        break;
        
      case 'worker':
        console.log('Starting worker...');
        await runCommand('node', ['backend/workers/worker.js']);
        break;
        
      case 'frontend':
        console.log('Starting frontend...');
        process.chdir('frontend');
        await runCommand('npm', ['start']);
        break;
        
      case 'docker':
        console.log('Starting with Docker Compose...');
        await runCommand('docker-compose', ['up', '--build']);
        break;
        
      case 'install':
        console.log('Installing dependencies...');
        await runCommand('npm', ['install']);
        console.log('Installing frontend dependencies...');
        await runCommand('npm', ['run', 'install:frontend']);
        break;
        
      default:
        console.log(`
AI Job Queue System

Usage:
  node index.js <command>

Commands:
  backend    Start the backend server
  worker     Start the job worker
  frontend   Start the frontend development server
  docker     Start everything with Docker Compose
  install    Install all dependencies

For development:
  1. Run 'node index.js install' to install dependencies
  2. Start Redis: docker run -d -p 6379:6379 redis:alpine
  3. Start backend: node index.js backend
  4. Start worker: node index.js worker  
  5. Start frontend: node index.js frontend

For production:
  node index.js docker
        `);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
