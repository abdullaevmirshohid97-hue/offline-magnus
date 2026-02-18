const { execSync, spawn } = require('child_process');
const path = require('path');

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');

console.log('Starting Clinic Management System...');

try {
  console.log('Running database migrations...');
  execSync('npx prisma migrate deploy', { cwd: backendDir, stdio: 'inherit' });
} catch (e) {
  console.log('Migration skipped or already up to date');
}

const backend = spawn('node', ['dist/src/main'], {
  cwd: backendDir,
  stdio: 'inherit',
  env: { ...process.env }
});

backend.on('error', (err) => {
  console.error('Backend failed to start:', err.message);
  process.exit(1);
});

setTimeout(() => {
  const frontend = spawn('npx', ['next', 'start', '-p', '5000', '-H', '0.0.0.0'], {
    cwd: frontendDir,
    stdio: 'inherit',
    env: { ...process.env }
  });

  frontend.on('error', (err) => {
    console.error('Frontend failed to start:', err.message);
    process.exit(1);
  });

  frontend.on('exit', (code) => {
    console.error('Frontend exited with code:', code);
    process.exit(code || 1);
  });
}, 2000);

backend.on('exit', (code) => {
  console.error('Backend exited with code:', code);
  process.exit(code || 1);
});

process.on('SIGTERM', () => {
  backend.kill('SIGTERM');
  process.exit(0);
});

process.on('SIGINT', () => {
  backend.kill('SIGINT');
  process.exit(0);
});
