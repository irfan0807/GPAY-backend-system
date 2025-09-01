const { spawn } = require('child_process');
const path = require('path');

const services = [
  { name: 'api-gateway', port: 3000, path: 'services/api-gateway' },
  { name: 'user-service', port: 3002, path: 'services/user-service' },
  { name: 'payment-service', port: 3004, path: 'services/payment-service' },
  { name: 'notification-service', port: 3006, path: 'services/notification-service' },
];

async function startDevelopmentServices() {
  console.log('🔧 Starting development environment...\n');

  // Start infrastructure services with Docker Compose
  console.log('🐳 Starting infrastructure services...');
  const dockerProcess = spawn('docker-compose', ['up', '-d', 'mongodb-primary', 'redis', 'rabbitmq', 'kafka', 'zookeeper'], {
    stdio: 'inherit',
  });

  await new Promise((resolve, reject) => {
    dockerProcess.on('close', (code) => {
      if (code === 0) {
        resolve(code);
      } else {
        reject(new Error(`Docker Compose failed with code ${code}`));
      }
    });
  });

  // Wait for services to be ready
  console.log('⏳ Waiting for infrastructure services to be ready...');
  await new Promise(resolve => setTimeout(resolve, 10000));

  // Start application services in development mode
  for (const service of services) {
    console.log(`🚀 Starting ${service.name} in development mode...`);
    
    const serviceProcess = spawn('npx', ['ts-node', 'src/index.ts'], {
      cwd: path.join(__dirname, '..', service.path),
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PORT: service.port.toString(),
        NODE_ENV: 'development',
      },
    });

    serviceProcess.stdout.on('data', (data) => {
      console.log(`[${service.name}] ${data.toString().trim()}`);
    });

    serviceProcess.stderr.on('data', (data) => {
      console.error(`[${service.name}] ERROR: ${data.toString().trim()}`);
    });

    serviceProcess.on('close', (code) => {
      console.log(`[${service.name}] Process exited with code ${code}`);
    });

    // Wait between service starts
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  console.log('\n✅ Development environment ready!');
  console.log('🌐 API Gateway: http://localhost:3000');
  console.log('📊 GraphQL Playground: http://localhost:3000/graphql');
  console.log('🐰 RabbitMQ Management: http://localhost:15672 (admin/password)');
  console.log('📈 Prometheus: http://localhost:9090');
  console.log('📊 Grafana: http://localhost:3001 (admin/admin)');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down development environment...');
  spawn('docker-compose', ['down'], { stdio: 'inherit' });
  process.exit(0);
});

startDevelopmentServices().catch((error) => {
  console.error('❌ Failed to start development environment:', error);
  process.exit(1);
});