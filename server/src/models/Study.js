import mongoose from 'mongoose';
import crypto from 'crypto';

const evaluatorInviteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    inviteToken: {
      type: String,
      default: () => crypto.randomBytes(12).toString('hex')
    },
    completedAt: { type: Date, default: null }
  },
  { _id: true }
);

const studySchema = new mongoose.Schema(
  {
    researcherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Study title is required'],
      trim: true,
      maxlength: 200
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    targetUrl: {
      type: String,
      required: [true, 'Target website or prototype URL is required'],
      trim: true
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'closed'],
      default: 'draft',
      index: true
    },
    shareToken: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(16).toString('hex')
    },
    evaluatorInvites: [evaluatorInviteSchema],
    conclusions: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

studySchema.index({ 'evaluatorInvites.inviteToken': 1 });

export default mongoose.model('Study', studySchema);