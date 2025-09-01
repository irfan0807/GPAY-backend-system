import mongoose, { Document, Schema } from 'mongoose';

export interface IMerchant extends Document {
  _id: string;
  businessName: string;
  businessType: string;
  email: string;
  phone: string;
  website?: string;
  description?: string;
  status: 'pending' | 'approved' | 'suspended' | 'rejected';
  verification: {
    isVerified: boolean;
    documents: Array<{
      type: string;
      url: string;
      uploadedAt: Date;
    }>;
    verifiedAt?: Date;
  };
  businessInfo: {
    taxId: string;
    registrationNumber: string;
    address: {
      street: string;
      city: string;
      state: string;
      country: string;
      zipCode: string;
    };
  };
  paymentSettings: {
    acceptedMethods: string[];
    fees: {
      percentage: number;
      fixed: number;
    };
    settlementSchedule: 'daily' | 'weekly' | 'monthly';
  };
  bankAccount: {
    accountNumber: string;
    routingNumber: string;
    bankName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const MerchantSchema = new Schema<IMerchant>({
  businessName: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  businessType: {
    type: String,
    required: true,
    enum: ['retail', 'restaurant', 'e-commerce', 'service', 'nonprofit', 'other'],
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  website: {
    type: String,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'suspended', 'rejected'],
    default: 'pending',
    index: true,
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false,
    },
    documents: [{
      type: {
        type: String,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
    }],
    verifiedAt: Date,
  },
  businessInfo: {
    taxId: {
      type: String,
      required: true,
    },
    registrationNumber: {
      type: String,
      required: true,
    },
    address: {
      street: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      country: {
        type: String,
        required: true,
      },
      zipCode: {
        type: String,
        required: true,
      },
    },
  },
  paymentSettings: {
    acceptedMethods: [{
      type: String,
      enum: ['card', 'bank_transfer', 'digital_wallet'],
    }],
    fees: {
      percentage: {
        type: Number,
        default: 2.9,
        min: 0,
        max: 10,
      },
      fixed: {
        type: Number,
        default: 0.30,
        min: 0,
      },
    },
    settlementSchedule: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'daily',
    },
  },
  bankAccount: {
    accountNumber: {
      type: String,
      required: true,
    },
    routingNumber: {
      type: String,
      required: true,
    },
    bankName: {
      type: String,
      required: true,
    },
  },
}, {
  timestamps: true,
  versionKey: false,
});

// Indexes
MerchantSchema.index({ businessName: 1 });
MerchantSchema.index({ status: 1 });
MerchantSchema.index({ 'verification.isVerified': 1 });
MerchantSchema.index({ createdAt: -1 });

export const Merchant = mongoose.model<IMerchant>('Merchant', MerchantSchema);