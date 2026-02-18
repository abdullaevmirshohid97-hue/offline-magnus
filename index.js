const { execSync } = require('child_process');
const path = require('path');
const http = require('http');
const { parse } = require('url');

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');
const PORT = parseInt(process.env.PORT || '5000', 10);

let nestInstance = null;
let nextHandler = null;
let appReady = false;

const server = http.createServer((req, res) => {
  const parsedUrl = parse(req.url, true);

  if (parsedUrl.pathname === '/' && !appReady) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'starting' }));
    return;
  }

  if (!appReady) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'starting' }));
    return;
  }

  if (parsedUrl.pathname.startsWith('/api/') || parsedUrl.pathname === '/api') {
    nestInstance(req, res);
  } else {
    nextHandler(req, res, parsedUrl);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on port ${PORT} (starting up...)`);
  bootstrap();
});

async function bootstrap() {
  try {
    runMigrations();
  } catch (e) {
    console.log('Migration error (non-fatal):', e.message);
  }

  const { NestFactory } = require(path.join(backendDir, 'node_modules/@nestjs/core'));
  const { AppModule } = require(path.join(backendDir, 'dist/src/app.module'));
  const { ValidationPipe } = require(path.join(backendDir, 'node_modules/@nestjs/common'));

  const next = require(path.join(frontendDir, 'node_modules/next'));
  const nextApp = next({
    dev: process.env.NODE_ENV !== 'production',
    dir: frontendDir,
    port: PORT,
    hostname: '0.0.0.0'
  });
  nextHandler = nextApp.getRequestHandler();

  await nextApp.prepare();
  console.log('Next.js ready');

  const nestApp = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  nestApp.setGlobalPrefix('api');
  nestApp.useGlobalPipes(new ValidationPipe({
    whitelist: true, forbidNonWhitelisted: true,
    transform: true, transformOptions: { enableImplicitConversion: true }
  }));
  nestApp.enableCors({ origin: true, credentials: true });

  nestInstance = nestApp.getHttpAdapter().getInstance();
  await nestApp.init();
  console.log('NestJS ready');

  appReady = true;
  console.log(`Clinic System fully ready on port ${PORT}`);

  process.on('SIGTERM', () => {
    console.log('Shutting down...');
    server.close();
    nestApp.close();
    setTimeout(() => process.exit(0), 2000);
  });

  process.on('SIGINT', () => {
    console.log('Shutting down...');
    server.close();
    nestApp.close();
    setTimeout(() => process.exit(0), 2000);
  });
}

function runMigrations() {
  try {
    execSync('npx prisma migrate deploy --schema=prisma/schema.prisma', {
      cwd: backendDir, stdio: 'inherit', timeout: 30000
    });
    console.log('Migrations completed');
    return;
  } catch (e) {
    console.log('migrate deploy failed, trying db push...');
  }
  try {
    execSync('npx prisma db push --schema=prisma/schema.prisma --accept-data-loss', {
      cwd: backendDir, stdio: 'inherit', timeout: 30000
    });
    console.log('Database schema pushed');
  } catch (e2) {
    console.log('Database sync failed, starting anyway');
  }
}
