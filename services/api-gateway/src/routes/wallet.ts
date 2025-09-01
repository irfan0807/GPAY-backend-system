import { Router } from 'express';
import { authenticateToken } from '@shared/middleware/auth';
import { Wallet } from '@shared/database/models/Wallet';
import { logger } from '@shared/utils/logger';
import { validateRequest } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

const createWalletSchema = Joi.object({
  currency: Joi.string().length(3).uppercase().default('USD'),
});

const addCardSchema = Joi.object({
  cardToken: Joi.string().required(),
  isDefault: Joi.boolean().default(false),
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    res.json({ wallet: wallet.toJSON() });
  } catch (error) {
    logger.error('Wallet fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/create', authenticateToken, validateRequest(createWalletSchema), async (req, res) => {
  try {
    const { currency } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Check if wallet already exists
    const existingWallet = await Wallet.findOne({ userId });
    if (existingWallet) {
      return res.status(409).json({ error: 'Wallet already exists' });
    }

    const wallet = new Wallet({
      userId,
      currency,
      balance: 0,
    });

    await wallet.save();

    logger.info(`Wallet created for user: ${userId}`);

    res.status(201).json({
      wallet: wallet.toJSON(),
      message: 'Wallet created successfully',
    });
  } catch (error) {
    logger.error('Wallet creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/add-card', authenticateToken, validateRequest(addCardSchema), async (req, res) => {
  try {
    const { cardToken, isDefault } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // In a real implementation, you would process the card token with Stripe
    const newCard = {
      id: `card_${Date.now()}`,
      last4: '4242',
      brand: 'visa',
      isDefault,
      expiryMonth: 12,
      expiryYear: 2025,
    };

    // If this card is set as default, update other cards
    if (isDefault) {
      wallet.linkedCards.forEach(card => {
        card.isDefault = false;
      });
    }

    wallet.linkedCards.push(newCard);
    await wallet.save();

    logger.info(`Card added to wallet for user: ${userId}`);

    res.status(201).json({
      card: newCard,
      message: 'Card added successfully',
    });
  } catch (error) {
    logger.error('Add card error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as walletRouter };