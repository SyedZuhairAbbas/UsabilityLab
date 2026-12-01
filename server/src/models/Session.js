import mongoose from 'mongoose';

const taskResultSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true
    },
    participantId: {
      type: String,
      required: true
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true
    },
    durationSeconds: {
      type: Number,
      required: true,
      min: 0
    },
    success: {
      type: Boolean,
      required: true
    },
    errorCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    moderatorLogged: {
      type: Boolean,
      default: false
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: true }
);

const sessionSchema = new mongoose.Schema(
  {
    studyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Study',
      required: true,
      index: true
    },
    participantIdentifier: {
      type: String,
      required: [true, 'Participant name or ID is required'],
      trim: true
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress'
    },
    moderatorModeUsed: {
      type: Boolean,
      default: false
    },
    taskResults: [taskResultSchema],
    startedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

sessionSchema.index({ studyId: 1, status: 1 });

export default mongoose.model('Session', sessionSchema);