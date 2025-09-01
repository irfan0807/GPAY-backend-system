// Global test setup
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27017/payment_system_test';
process.env.REDIS_URL = 'redis://localhost:6379/1';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.ENCRYPTION_SECRET = 'test-encryption-secret-32-chars!!';

// Increase timeout for integration tests
jest.setTimeout(30000);

// Mock external services in tests
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    paymentIntents: {
      create: jest.fn().mockResolvedValue({
        id: 'pi_test_123',
        status: 'succeeded',
      }),
    },
    refunds: {
      create: jest.fn().mockResolvedValue({
        id: 'ref_test_123',
        status: 'succeeded',
      }),
    },
  }));
});

// Clean up after tests
afterAll(async () => {
  // Close database connections
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
});