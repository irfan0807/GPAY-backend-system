const { spawn } = require('child_process');
const path = require('path');

const services = [
  { name: 'api-gateway', port: 3000, path: 'services/api-gateway' },
  { name: 'auth-service', port: 3001, path: 'services/auth-service' },
  { name: 'user-service', port: 3002, path: 'services/user-service' },
  { name: 'wallet-service', port: 3003, path: 'services/wallet-service' },
  { name: 'payment-service', port: 3004, path: 'services/payment-service' },
  { name: 'transaction-service', port: 3005, path: 'services/transaction-service' },
  { name: 'notification-service', port: 3006, path: 'services/notification-service' },
  { name: 'merchant-service', port: 3007, path: 'services/merchant-service' },
  { name: 'analytics-service', port: 3008, path: 'services/analytics-service' },
];

async function startServices() {
  console.log('🚀 Starting all payment system services...\n');

  for (const service of services) {
    console.log(`📦 Starting ${service.name} on port ${service.port}...`);
    
    const serviceProcess = spawn('npm', ['start'], {
      cwd: path.join(__dirname, '..', service.path),
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PORT: service.port.toString(),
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

    // Wait a bit between service starts
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log('\n✅ All services started successfully!');
  console.log('🌐 API Gateway available at: http://localhost:3000');
  console.log('📊 GraphQL Playground: http://localhost:3000/graphql');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down all services...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down all services...');
  process.exit(0);
});

startServices().catch((error) => {
  console.error('❌ Failed to start services:', error);
  process.exit(1);
});