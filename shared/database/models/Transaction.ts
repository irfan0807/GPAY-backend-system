import mongoose, { Document, Schema } from 'mongoose';

export interface ITransaction extends Document {
  _id: string;
  transactionId: string;
  userId: string;
  type: 'payment' | 'transfer' | 'refund' | 'deposit' | 'withdrawal';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  fee: number;
  netAmount: number;
  description: string;
  metadata: {
    merchantId?: string;
    orderId?: string;
    paymentMethodId?: string;
    failureReason?: string;
    processingTime?: number;
  };
  participants: {
    sender?: {
      id: string;
      type: 'user' | 'merchant' | 'system';
    };
    receiver?: {
      id: string;
      type: 'user' | 'merchant' | 'system';
    };
  };
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

const TransactionSchema = new Schema<ITransaction>({
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['payment', 'transfer', 'refund', 'deposit', 'withdrawal'],
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'pending',
    index: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    required: true,
    default: 'USD',
    uppercase: true,
  },
  fee: {
    type: Number,
    default: 0,
    min: 0,
  },
  netAmount: {
    type: Number,
    required: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  metadata: {
    merchantId: String,
    orderId: String,
    paymentMethodId: String,
    failureReason: String,
    processingTime: Number,
  },
  participants: {
    sender: {
      id: String,
      type: {
        type: String,
        enum: ['user', 'merchant', 'system'],
      },
    },
    receiver: {
      id: String,
      type: {
        type: String,
        enum: ['user', 'merchant', 'system'],
      },
    },
  },
  completedAt: Date,
}, {
  timestamps: true,
  versionKey: false,
});

// Compound indexes for complex queries
TransactionSchema.index({ userId: 1, createdAt: -1 });
TransactionSchema.index({ status: 1, createdAt: -1 });
TransactionSchema.index({ type: 1, status: 1 });
TransactionSchema.index({ 'participants.sender.id': 1, 'participants.receiver.id': 1 });
TransactionSchema.index({ 'metadata.merchantId': 1, createdAt: -1 });

// Calculate net amount before saving
TransactionSchema.pre<ITransaction>('save', function (next) {
  this.netAmount = this.amount - this.fee;
  next();
});

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);