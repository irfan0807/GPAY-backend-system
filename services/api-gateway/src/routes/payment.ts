import { Router } from 'express';
import { authenticateToken } from '@shared/middleware/auth';
import { paymentRateLimiter } from '@shared/middleware/rateLimiter';
import { Transaction } from '@shared/database/models/Transaction';
import { Wallet } from '@shared/database/models/Wallet';
import { logger } from '@shared/utils/logger';
import { validateRequest } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

const paymentSchema = Joi.object({
  amount: Joi.number().positive().required(),
  currency: Joi.string().length(3).uppercase().default('USD'),
  description: Joi.string().required(),
  paymentMethodId: Joi.string().required(),
  recipientId: Joi.string().optional(),
});

router.post('/initiate', authenticateToken, paymentRateLimiter, validateRequest(paymentSchema), async (req, res) => {
  try {
    const { amount, currency, description, paymentMethodId, recipientId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Check wallet balance for transfers
    if (recipientId) {
      const wallet = await Wallet.findOne({ userId });
      if (!wallet || wallet.balance < amount) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }
    }

    const transaction = new Transaction({
      transactionId: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      type: recipientId ? 'transfer' : 'payment',
      amount,
      currency,
      fee: amount * 0.029, // 2.9% fee
      description,
      metadata: {
        paymentMethodId,
      },
      participants: {
        sender: {
          id: userId,
          type: 'user',
        },
        receiver: recipientId ? {
          id: recipientId,
          type: 'user',
        } : undefined,
      },
    });

    await transaction.save();

    logger.info(`Payment initiated: ${transaction.transactionId}`);

    res.status(201).json({
      transaction: transaction.toJSON(),
      message: 'Payment initiated successfully',
    });
  } catch (error) {
    logger.error('Payment initiation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const transactions = await Transaction.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Transaction.countDocuments({ userId });

    res.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('Transaction history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:transactionId', authenticateToken, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const transaction = await Transaction.findOne({ transactionId, userId });
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ transaction: transaction.toJSON() });
  } catch (error) {
    logger.error('Transaction fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as paymentRouter };