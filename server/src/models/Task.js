import mongoose from 'mongoose';

const subtaskSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true, default: 0 },
    description: { type: String, required: true, trim: true },
    expectedAction: { type: String, required: true, trim: true },
    possibleError: { type: String, trim: true, default: '' }
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    studyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Study',
      required: true,
      index: true
    },
    order: {
      type: Number,
      required: true,
      default: 0
    },
    name: {
      type: String,
      required: [true, 'Task name is required'],
      trim: true
    },
    goal: {
      type: String,
      required: [true, 'Task goal is required'],
      trim: true
    },
    subtasks: [subtaskSchema]
  },
  { timestamps: true }
);

taskSchema.index({ studyId: 1, order: 1 });

export default mongoose.model('Task', taskSchema);