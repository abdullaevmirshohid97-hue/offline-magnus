const { execSync, spawn } = require('child_process');
const path = require('path');
const http = require('http');

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');

console.log('Starting Clinic Management System...');

function runMigrations() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      console.log(`Running database migrations (attempt ${attempt}/3)...`);
      execSync('npx prisma migrate deploy --schema=prisma/schema.prisma', {
        cwd: backendDir,
        stdio: 'inherit',
        timeout: 30000
      });
      console.log('Migrations completed successfully');
      return true;
    } catch (e) {
      console.log(`Migration attempt ${attempt} failed: ${e.message}`);
      if (attempt < 3) {
        console.log('Retrying in 3 seconds...');
        execSync('sleep 3');
      }
    }
  }
  console.log('Migrations failed after 3 attempts, starting anyway...');
  return false;
}

runMigrations();

const backend = spawn('node', ['dist/src/main'], {
  cwd: backendDir,
  stdio: 'inherit',
  env: { ...process.env }
});

let frontendProcess = null;

backend.on('error', (err) => {
  console.error('Backend failed to start:', err.message);
});

function startFrontend() {
  console.log('Starting frontend...');
  frontendProcess = spawn('npx', ['next', 'start', '-p', '5000', '-H', '0.0.0.0'], {
    cwd: frontendDir,
    stdio: 'inherit',
    env: { ...process.env }
  });

  frontendProcess.on('error', (err) => {
    console.error('Frontend failed to start:', err.message);
  });

  frontendProcess.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error('Frontend exited with code:', code);
    }
  });
}

function waitForBackend(retries, delay) {
  if (retries <= 0) {
    console.log('Backend not responding, starting frontend anyway...');
    startFrontend();
    return;
  }

  const req = http.get('http://localhost:3001/api/health', (res) => {
    if (res.statusCode === 200) {
      console.log('Backend is ready');
      startFrontend();
    } else {
      setTimeout(() => waitForBackend(retries - 1, delay), delay);
    }
  });

  req.on('error', () => {
    setTimeout(() => waitForBackend(retries - 1, delay), delay);
  });

  req.setTimeout(2000, () => {
    req.destroy();
    setTimeout(() => waitForBackend(retries - 1, delay), delay);
  });
}

waitForBackend(15, 2000);

backend.on('exit', (code) => {
  console.error('Backend exited with code:', code);
  if (frontendProcess) frontendProcess.kill('SIGTERM');
  process.exit(code || 1);
});

function cleanup() {
  console.log('Shutting down...');
  if (backend) backend.kill('SIGTERM');
  if (frontendProcess) frontendProcess.kill('SIGTERM');
  setTimeout(() => process.exit(0), 3000);
}

process.on('SIGTERM', cleanup);
process.on('SIGINT', cleanup);
