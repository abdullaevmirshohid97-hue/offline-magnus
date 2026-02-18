const { execSync, spawn } = require('child_process');
const path = require('path');

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');
const isProduction = process.env.NODE_ENV === 'production';

console.log('Starting Clinic Management System...');
console.log('Environment:', process.env.NODE_ENV || 'development');

function runMigrations() {
  try {
    console.log('Running database migrations...');
    execSync('npx prisma migrate deploy --schema=prisma/schema.prisma', {
      cwd: backendDir,
      stdio: 'inherit',
      timeout: 30000
    });
    console.log('Migrations completed successfully');
    return;
  } catch (e) {
    console.log('prisma migrate deploy failed, trying prisma db push...');
  }

  try {
    execSync('npx prisma db push --schema=prisma/schema.prisma --accept-data-loss', {
      cwd: backendDir,
      stdio: 'inherit',
      timeout: 30000
    });
    console.log('Database schema pushed successfully');
  } catch (e2) {
    console.log('Database sync failed, starting anyway:', e2.message);
  }
}

runMigrations();

let backendProcess = null;
let frontendProcess = null;

console.log('Starting backend on port 3001...');
backendProcess = spawn('node', ['dist/src/main'], {
  cwd: backendDir,
  stdio: 'inherit',
  env: { ...process.env, BACKEND_PORT: '3001' }
});

backendProcess.on('error', (err) => {
  console.error('Backend failed to start:', err.message);
});

backendProcess.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error('Backend exited with code:', code);
    cleanup();
  }
});

setTimeout(() => {
  const frontendPort = '5000';
  console.log(`Starting frontend on port ${frontendPort}...`);

  const frontendCmd = isProduction ? 'start' : 'dev';
  frontendProcess = spawn('npx', ['next', frontendCmd, '-p', frontendPort, '-H', '0.0.0.0'], {
    cwd: frontendDir,
    stdio: 'inherit',
    env: { ...process.env, PORT: frontendPort }
  });

  frontendProcess.on('error', (err) => {
    console.error('Frontend failed to start:', err.message);
  });

  frontendProcess.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error('Frontend exited with code:', code);
      cleanup();
    }
  });
}, 3000);

function cleanup() {
  console.log('Shutting down...');
  try { if (backendProcess) backendProcess.kill('SIGTERM'); } catch (e) {}
  try { if (frontendProcess) frontendProcess.kill('SIGTERM'); } catch (e) {}
  setTimeout(() => process.exit(0), 2000);
}

process.on('SIGTERM', cleanup);
process.on('SIGINT', cleanup);
