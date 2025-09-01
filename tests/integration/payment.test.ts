import request from 'supertest';
import { mongodb } from '@shared/database/mongodb';
import { User } from '@shared/database/models/User';
import { Transaction } from '@shared/database/models/Transaction';
import { generateTokens } from '@shared/middleware/auth';

describe('Payment Integration Tests', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    await mongodb.connect();
  });

  afterAll(async () => {
    await mongodb.disconnect();
  });

  beforeEach(async () => {
    // Clean test data
    await User.deleteMany({});
    await Transaction.deleteMany({});

    // Create test user
    const user = new User({
      email: 'test@example.com',
      phone: '+1234567890',
      firstName: 'Test',
      lastName: 'User',
      password: 'testpassword123',
      isVerified: true,
      isActive: true,
    });

    await user.save();
    userId = user._id.toString();

    // Generate auth token
    const tokens = generateTokens({
      id: userId,
      email: user.email,
      role: 'user',
    });
    authToken = tokens.accessToken;
  });

  describe('POST /api/v1/payments/initiate', () => {
    it('should initiate a payment successfully', async () => {
      const paymentData = {
        amount: 99.99,
        currency: 'USD',
        description: 'Test payment',
        paymentMethodId: 'pm_test_123',
      };

      const response = await request('http://localhost:3000')
        .post('/api/v1/payments/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(paymentData)
        .expect(201);

      expect(response.body.transaction).toBeDefined();
      expect(response.body.transaction.amount).toBe(99.99);
      expect(response.body.transaction.currency).toBe('USD');
      expect(response.body.transaction.status).toBe('pending');
    });

    it('should reject payment without authentication', async () => {
      const paymentData = {
        amount: 99.99,
        currency: 'USD',
        description: 'Test payment',
        paymentMethodId: 'pm_test_123',
      };

      await request('http://localhost:3000')
        .post('/api/v1/payments/initiate')
        .send(paymentData)
        .expect(401);
    });

    it('should validate payment data', async () => {
      const invalidPaymentData = {
        amount: -10, // Invalid negative amount
        currency: 'INVALID',
        description: '',
      };

      await request('http://localhost:3000')
        .post('/api/v1/payments/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidPaymentData)
        .expect(400);
    });
  });

  describe('GET /api/v1/payments/history', () => {
    it('should retrieve payment history', async () => {
      // Create test transactions
      const transaction1 = new Transaction({
        transactionId: 'txn_test_1',
        userId,
        type: 'payment',
        amount: 50.00,
        currency: 'USD',
        fee: 1.45,
        description: 'Test payment 1',
        status: 'completed',
      });

      const transaction2 = new Transaction({
        transactionId: 'txn_test_2',
        userId,
        type: 'transfer',
        amount: 25.00,
        currency: 'USD',
        fee: 0.00,
        description: 'Test transfer',
        status: 'pending',
      });

      await transaction1.save();
      await transaction2.save();

      const response = await request('http://localhost:3000')
        .get('/api/v1/payments/history')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.transactions).toHaveLength(2);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBe(2);
    });
  });
});