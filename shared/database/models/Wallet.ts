import mongoose, { Document, Schema } from 'mongoose';

export interface IWallet extends Document {
  _id: string;
  userId: string;
  balance: number;
  currency: string;
  status: 'active' | 'suspended' | 'closed';
  limits: {
    daily: number;
    monthly: number;
    transaction: number;
  };
  linkedCards: Array<{
    id: string;
    last4: string;
    brand: string;
    isDefault: boolean;
    expiryMonth: number;
    expiryYear: number;
  }>;
  linkedBankAccounts: Array<{
    id: string;
    bankName: string;
    accountNumber: string;
    routingNumber: string;
    isDefault: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const WalletSchema = new Schema<IWallet>({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  balance: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
  },
  currency: {
    type: String,
    required: true,
    default: 'USD',
    uppercase: true,
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'closed'],
    default: 'active',
    index: true,
  },
  limits: {
    daily: {
      type: Number,
      default: 10000, // $10,000 daily limit
    },
    monthly: {
      type: Number,
      default: 50000, // $50,000 monthly limit
    },
    transaction: {
      type: Number,
      default: 5000, // $5,000 per transaction
    },
  },
  linkedCards: [{
    id: {
      type: String,
      required: true,
    },
    last4: {
      type: String,
      required: true,
    },
    brand: {
      type: String,
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    expiryMonth: {
      type: Number,
      required: true,
    },
    expiryYear: {
      type: Number,
      required: true,
    },
  }],
  linkedBankAccounts: [{
    id: {
      type: String,
      required: true,
    },
    bankName: {
      type: String,
      required: true,
    },
    accountNumber: {
      type: String,
      required: true,
    },
    routingNumber: {
      type: String,
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  }],
}, {
  timestamps: true,
  versionKey: false,
});

// Indexes for performance
WalletSchema.index({ userId: 1 });
WalletSchema.index({ status: 1 });
WalletSchema.index({ currency: 1 });
WalletSchema.index({ createdAt: -1 });

export const Wallet = mongoose.model<IWallet>('Wallet', WalletSchema);